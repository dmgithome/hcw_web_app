<template>
  <div class="space-y-4">
    <div class="flex items-center gap-2">
      <n-input
        v-model:value="keyword"
        placeholder="搜索地点名称/备注"
        style="width: 240px"
        @keydown.enter="fetchList"
      />
      <n-select v-model:value="statusFilter" :options="statusOptions" style="width: 160px" @update:value="fetchList" />
      <n-button type="primary" @click="fetchList">查询</n-button>
      <n-button @click="resetFilter">重置</n-button>
      <n-button type="primary" class="ml-auto" @click="openBatchCreate">批量新增</n-button>
      <n-button type="primary" @click="openCreate">新增地点</n-button>
    </div>

    <n-data-table :columns="columns" :data="rows" :loading="loading" :row-key="row => row.id" />

    <n-modal :show="showModal" preset="card" :title="modalTitle" :mask-closable="false" @update:show="onClose">
      <n-form :model="form" label-placement="left" label-width="88">
        <n-form-item label="名称" required>
          <n-input v-model:value="form.name" placeholder="请输入地点名称" />
        </n-form-item>
        <n-form-item label="类型" required>
          <n-select v-model:value="form.type" :options="typeOptions" placeholder="请选择仓库类型" />
        </n-form-item>
        <n-form-item label="启用">
          <n-switch v-model:value="form.is_active" />
        </n-form-item>
        <n-form-item label="备注">
          <n-input v-model:value="form.description" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" />
        </n-form-item>
      </n-form>
      <template #action>
        <n-button @click="onClose">取消</n-button>
        <n-button type="primary" :loading="submitting" @click="onSubmit">确定</n-button>
      </template>
    </n-modal>

    <n-modal
      :show="showBatchModal"
      preset="card"
      title="批量新增地点"
      :mask-closable="false"
      @update:show="onBatchClose"
    >
      <n-form :model="batchForm" label-placement="left" label-width="88">
        <n-form-item label="名称前缀" required>
          <n-input v-model:value="batchForm.prefix" placeholder="如：手术间" />
        </n-form-item>
        <n-form-item label="序号范围" required>
          <div class="flex items-center gap-2">
            <n-input-number v-model:value="batchForm.start" :min="1" placeholder="起始" style="width: 100px" />
            <span>至</span>
            <n-input-number v-model:value="batchForm.end" :min="1" placeholder="结束" style="width: 100px" />
          </div>
        </n-form-item>
        <n-form-item label="类型" required>
          <n-select v-model:value="batchForm.type" :options="typeOptions" placeholder="请选择仓库类型" />
        </n-form-item>
        <n-form-item label="启用">
          <n-switch v-model:value="batchForm.is_active" />
        </n-form-item>
      </n-form>
      <div v-if="batchPreview.length" class="mt-2 text-gray-500 text-sm">
        预览：{{ batchPreview.slice(0, 5).join('、')
        }}{{ batchPreview.length > 5 ? `...共${batchPreview.length}个` : '' }}
      </div>
      <template #action>
        <n-button @click="onBatchClose">取消</n-button>
        <n-button type="primary" :loading="batchSubmitting" @click="onBatchSubmit">确定</n-button>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { h, onMounted, ref, computed } from 'vue';
import { useMessage, NButton, NSwitch, NSelect, NInputNumber } from 'naive-ui';
import {
  listLocations,
  createLocation,
  updateLocation,
  patchLocationStatus,
  setDefaultLocation,
  type LocationItem
} from '@/service/api/locations';

const message = useMessage();

const loading = ref(false);
const submitting = ref(false);
const rows = ref<LocationItem[]>([]);

const keyword = ref<string>('');
const statusFilter = ref<'all' | 'enabled' | 'disabled'>('all');
const statusOptions = [
  { label: '全部', value: 'all' },
  { label: '启用', value: 'enabled' },
  { label: '停用', value: 'disabled' }
];

const typeOptions = [
  { label: '一级仓库', value: 'center' },
  { label: '二级仓库', value: 'room' }
];

const columns = [
  { title: '名称', key: 'name' },
  {
    title: '类型',
    key: 'type',
    render(row: LocationItem) {
      if (row.type === 'center') return '一级仓库';
      if (row.type === 'room') return '二级仓库';
      return row.type || '-';
    }
  },
  {
    title: '启用',
    key: 'is_active',
    render(row: LocationItem) {
      return h(NSwitch, {
        value: row.is_active,
        async onUpdateValue(v: boolean) {
          try {
            // 优先走 PATCH /status，失败则 PUT 回落
            const resp = await patchLocationStatus(row.id, v).catch(() => null);
            if (!resp) {
              await updateLocation(row.id, { is_active: v });
            }
            // eslint-disable-next-line require-atomic-updates
            row.is_active = v;
            message.success('状态已更新');
          } catch (e: any) {
            message.error(e?.msg || '状态更新失败');
          }
        }
      });
    }
  },
  {
    title: '默认入库/归还',
    key: 'is_default_inbound_return',
    render(row: LocationItem) {
      return h(NSwitch, {
        value: Boolean(row.is_default_inbound_return),
        async onUpdateValue(v: boolean) {
          try {
            // 开启：全局唯一 -> 服务端负责清零其它行
            await setDefaultLocation({ location_id: row.id, enabled: v });
            message.success(v ? '已设为默认' : '已取消默认');
            // 刷新以反映唯一性
            await fetchList();
          } catch (e: any) {
            message.error(e?.msg || '更新默认失败');
          }
        }
      });
    }
  },
  { title: '备注', key: 'description' },
  { title: '创建时间', key: 'created_at' },
  {
    title: '操作',
    key: 'actions',
    render(row: LocationItem) {
      return h(
        NButton,
        {
          size: 'small',
          onClick() {
            openEdit(row);
          }
        },
        { default: () => '编辑' }
      );
    }
  }
];

function normalizeList(data: any): LocationItem[] {
  // 兼容 {data:{items:[...]}} 或 {data:[...]} 或 {items:[...]}
  if (Array.isArray(data?.data)) return data.data as LocationItem[];
  if (Array.isArray(data?.items)) return data.items as LocationItem[];
  if (Array.isArray(data)) return data as LocationItem[];
  if (Array.isArray(data?.data?.items)) return data.data.items as LocationItem[];
  return [];
}

async function fetchList() {
  try {
    loading.value = true;
    // 请求全部数据，前端过滤
    const { data } = await listLocations();
    let list = normalizeList(data);
    // 状态过滤
    if (statusFilter.value === 'enabled') {
      list = list.filter(item => item.is_active === true);
    } else if (statusFilter.value === 'disabled') {
      list = list.filter(item => item.is_active === false);
    }
    // 关键字过滤
    const kw = keyword.value.trim().toLowerCase();
    if (kw) {
      list = list.filter(item => {
        const name = (item.name || '').toLowerCase();
        const desc = (item.description || '').toLowerCase();
        return name.includes(kw) || desc.includes(kw);
      });
    }
    rows.value = list.sort((a, b) => Number(a.id) - Number(b.id));
  } catch (e: any) {
    message.error(e?.msg || '加载地点失败');
  } finally {
    loading.value = false;
  }
}

const showModal = ref(false);
const editingId = ref<string | null>(null);
const form = ref<{ name: string; type?: string; is_active: boolean; description?: string }>({
  name: '',
  type: '',
  is_active: true,
  description: ''
});

const modalTitle = computed(() => (editingId.value ? '编辑地点' : '新增地点'));

function openCreate() {
  editingId.value = null;
  form.value = { name: '', type: '', is_active: true, description: '' };
  showModal.value = true;
}

function openEdit(row: LocationItem) {
  editingId.value = row.id;
  form.value = {
    name: row.name,
    type: row.type || '',
    is_active: Boolean(row.is_active),
    description: row.description || ''
  };
  showModal.value = true;
}

function onClose() {
  showModal.value = false;
}

async function onSubmit() {
  if (!form.value.name || form.value.name.trim().length === 0) {
    message.error('请填写名称');
    return;
  }
  if (!form.value.type) {
    message.error('请选择仓库类型');
    return;
  }
  const newName = form.value.name.trim();
  const hasDuplicate = rows.value.some(it => it.name.trim() === newName && it.id !== editingId.value);
  if (hasDuplicate) {
    message.error('地点名称已存在，请修改后再保存');
    return;
  }
  try {
    submitting.value = true;
    if (editingId.value) {
      await updateLocation(editingId.value, form.value);
      message.success('更新成功');
    } else {
      await createLocation(form.value);
      message.success('创建成功');
    }
    showModal.value = false;
    fetchList();
  } catch (e: any) {
    message.error(e?.msg || '提交失败');
  } finally {
    submitting.value = false;
  }
}

function resetFilter() {
  keyword.value = '';
  statusFilter.value = 'all';
  fetchList();
}

// 批量新增
const showBatchModal = ref(false);
const batchSubmitting = ref(false);
const batchForm = ref<{ prefix: string; start: number | null; end: number | null; type: string; is_active: boolean }>({
  prefix: '',
  start: 1,
  end: 10,
  type: '',
  is_active: true
});

const batchPreview = computed(() => {
  const { prefix, start, end } = batchForm.value;
  if (!prefix || !start || !end || end < start) return [];
  const names: string[] = [];
  for (let i = start; i <= end; i++) {
    names.push(`${prefix}${i}`);
  }
  return names;
});

function openBatchCreate() {
  batchForm.value = { prefix: '', start: 1, end: 10, type: '', is_active: true };
  showBatchModal.value = true;
}

function onBatchClose() {
  showBatchModal.value = false;
}

async function onBatchSubmit() {
  const { prefix, start, end, type, is_active } = batchForm.value;
  if (!prefix || !prefix.trim()) {
    message.error('请填写名称前缀');
    return;
  }
  if (!start || !end || end < start) {
    message.error('请填写正确的序号范围');
    return;
  }
  if (!type) {
    message.error('请选择仓库类型');
    return;
  }
  const count = end - start + 1;
  if (count > 100) {
    message.error('单次最多创建100个地点');
    return;
  }
  // 检查重名
  const existingNames = new Set(rows.value.map(r => r.name.trim()));
  const duplicates = batchPreview.value.filter(n => existingNames.has(n));
  if (duplicates.length > 0) {
    message.error(`以下名称已存在：${duplicates.slice(0, 3).join('、')}${duplicates.length > 3 ? '...' : ''}`);
    return;
  }
  try {
    batchSubmitting.value = true;
    let successCount = 0;
    for (const name of batchPreview.value) {
      await createLocation({ name, type, is_active });
      successCount++;
    }
    message.success(`成功创建 ${successCount} 个地点`);
    showBatchModal.value = false;
    fetchList();
  } catch (e: any) {
    message.error(e?.msg || '批量创建失败');
  } finally {
    batchSubmitting.value = false;
  }
}

onMounted(fetchList);
</script>

<style scoped>
.space-y-4 > * + * {
  margin-top: 1rem;
}
</style>
