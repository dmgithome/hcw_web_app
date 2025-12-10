<template>
  <n-modal :show="visible" preset="card" closable style="width: 650px; max-height: 550px" @update:show="handleCancel">
    <template #header>
      <h2 class="text-xl font-bold">SPD仓库列表</h2>
    </template>
    <n-spin :show="loading">
      <div style="max-height: 400px; overflow-y: auto">
        <n-data-table :columns="columns" :data="flattenedData" :row-key="row => row.id" size="small" />
      </div>
    </n-spin>
  </n-modal>
</template>

<script setup lang="ts">
defineOptions({
  name: 'SpdWarehouseDialog'
});

import { ref, computed, watch, h } from 'vue';
import { NButton, NTag, useMessage, useDialog } from 'naive-ui';
import { getAllRepositoryTree, updateCabinetGroup, unbindSpdWarehouse } from '@/service/api/deptcabinetgroup';

interface RepositoryItem {
  id: number;
  name: string;
  code?: string;
  type?: number | null;
  children?: RepositoryItem[];
  level?: number;
}

const props = defineProps<{
  visible: boolean;
  currentRpId: number | string | null;
  cabinetGroupId?: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'bindSuccess', payload: { rpName: string; rpId: number }): void;
  (e: 'unbindSuccess'): void;
}>();

const message = useMessage();
const dialog = useDialog();
const loading = ref(false);
const treeData = ref<RepositoryItem[]>([]);

// 绑定仓库
const handleBind = (row: RepositoryItem) => {
  dialog.warning({
    title: '确认绑定',
    content: `确定要绑定仓库「${row.name}」吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        loading.value = true;
        const params: any = {
          rpId: row.id,
          rpName: row.name
        };
        // 如果传入了货柜组ID，则指定更新哪个货柜组
        if (props.cabinetGroupId) {
          params.id = props.cabinetGroupId;
        }
        const { error } = await updateCabinetGroup(params);
        if (error) {
          message.error('绑定失败');
          return;
        }
        message.success('绑定成功');
        emit('bindSuccess', { rpId: row.id, rpName: row.name });
        emit('update:visible', false);
      } catch (_e) {
        message.error('绑定失败');
      } finally {
        loading.value = false;
      }
    }
  });
};

// 解绑仓库
const handleUnbind = (row: RepositoryItem) => {
  dialog.warning({
    title: '确认解绑',
    content: `确定要解除与仓库「${row.name}」的绑定吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        loading.value = true;
        const { error } = await unbindSpdWarehouse(String(row.id));
        if (error) {
          message.error('解绑失败');
          return;
        }
        message.success('解绑成功');
        emit('unbindSuccess');
        emit('update:visible', false);
      } catch (_e) {
        message.error('解绑失败');
      } finally {
        loading.value = false;
      }
    }
  });
};

// 扁平化树形数据用于表格展示
const flattenedData = computed(() => {
  const result: RepositoryItem[] = [];
  const flatten = (items: RepositoryItem[], level = 0) => {
    items.forEach(item => {
      result.push({ ...item, level });
      if (item.children?.length) {
        flatten(item.children, level + 1);
      }
    });
  };
  flatten(treeData.value);
  return result;
});

// 表格列定义
const columns = [
  {
    title: '仓库名称',
    key: 'name',
    render: (row: RepositoryItem) => {
      const indent = (row.level || 0) * 20;
      return h('span', { style: { paddingLeft: `${indent}px` } }, row.name);
    }
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    render: (row: RepositoryItem) => {
      if (row.id === props.currentRpId) {
        return h(NTag, { type: 'success', size: 'small' }, () => '当前绑定');
      }
      return null;
    }
  },
  {
    title: '操作',
    key: 'action',
    width: 100,
    render: (row: RepositoryItem) => {
      if (row.id === props.currentRpId) {
        return h(
          NButton,
          {
            type: 'error',
            size: 'small',
            onClick: () => handleUnbind(row)
          },
          () => '解绑'
        );
      }
      return h(
        NButton,
        {
          type: 'primary',
          size: 'small',
          onClick: () => handleBind(row)
        },
        () => '绑定'
      );
    }
  }
];

// 获取仓库列表
const fetchData = async () => {
  loading.value = true;
  try {
    const res = await getAllRepositoryTree();
    treeData.value = (res?.data as RepositoryItem[]) || [];
  } catch (_e) {
    message.error('获取仓库列表失败');
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.visible,
  val => {
    if (val) fetchData();
  }
);

const handleCancel = () => emit('update:visible', false);
</script>
