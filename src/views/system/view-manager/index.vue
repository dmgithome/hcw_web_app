<template>
  <div class="p-4 space-y-12">
    <n-card title="视图管理">
      <template #header-extra>
        <span class="text-gray-500">统一控制 SPD 视图数据的拉取与游标</span>
      </template>

      <div class="space-y-4">
        <n-space align="center" justify="space-between">
          <div class="text-sm text-gray-500">当前游标</div>
          <n-button tertiary size="small" @click="loadCursors">刷新</n-button>
        </n-space>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <n-card size="small" :bordered="true">
            <div class="text-xs text-gray-500">统一起点(view_fetch_begin_time)</div>
            <div class="mt-1 font-mono">{{ cursors.beginTime || '-' }}</div>
          </n-card>
          <n-card size="small" :bordered="true">
            <div class="text-xs text-gray-500">待上架游标</div>
            <div class="mt-1 font-mono">{{ cursors.pending || '-' }}</div>
          </n-card>
          <n-card size="small" :bordered="true">
            <div class="text-xs text-gray-500">待退库游标</div>
            <div class="mt-1 font-mono">{{ cursors.return || '-' }}</div>
          </n-card>
          <n-card size="small" :bordered="true">
            <div class="text-xs text-gray-500">待消耗游标</div>
            <div class="mt-1 font-mono">{{ cursors.consume || '-' }}</div>
          </n-card>
        </div>

        <n-divider></n-divider>

        <div class="flex items-center gap-4 flex-wrap">
          <n-checkbox-group v-model:value="selected">
            <n-checkbox value="pending">待上架</n-checkbox>
            <n-checkbox value="return">待退库</n-checkbox>
            <n-checkbox value="consume">待消耗</n-checkbox>
          </n-checkbox-group>
          <n-date-picker
            v-model:formatted-value="fromOverride"
            type="datetime"
            value-format="yyyy-MM-dd HH:mm:ss"
            format="yyyy-MM-dd HH:mm:ss"
            placeholder="可选：临时起点"
            style="width: 200px"
          />
          <n-button type="primary" :loading="loading" @click="handleTrigger">立即拉取一次</n-button>
          <span class="text-xs text-gray-500">将以“max(各自游标, 统一起点) - 5 分钟”为起点增量拉取</span>
        </div>

        <div v-if="queryBeginStr" class="text-xs text-gray-500">查询起点：{{ queryBeginStr }}</div>
      </div>
    </n-card>

    <n-card v-if="hasAnyResult" title="本次拉取结果">
      <n-tabs type="line">
        <n-tab-pane name="pending" tab="待上架">
          <n-data-table
            :columns="pendingCols"
            :data="result.items.pending?.list || []"
            :bordered="false"
            :striped="true"
            size="small"
          />
          <div class="text-xs text-gray-500 mt-2">共 {{ result.items.pending?.count || 0 }} 条</div>
        </n-tab-pane>
        <n-tab-pane name="return" tab="待退库">
          <n-data-table
            :columns="returnCols"
            :data="result.items.return?.list || []"
            :bordered="false"
            :striped="true"
            size="small"
          />
          <div class="text-xs text-gray-500 mt-2">共 {{ result.items.return?.count || 0 }} 条</div>
        </n-tab-pane>
        <n-tab-pane name="consume" tab="待消耗">
          <n-data-table
            :columns="consumeCols"
            :data="result.items.consume?.list || []"
            :bordered="false"
            :striped="true"
            size="small"
          />
          <div class="text-xs text-gray-500 mt-2">
            共 {{ result.items.consume?.count || 0 }} 条；已应用 {{ result.items.consume?.handled || 0 }}
          </div>
        </n-tab-pane>
      </n-tabs>
    </n-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { useMessage, useDialog } from 'naive-ui';
import { getViewCursors, triggerViewFetch } from '@/service/api/system';

const message = useMessage();
const dialog = useDialog();

const cursors = ref<{ beginTime?: string; pending?: string; return?: string; consume?: string }>({});
const selected = ref<Array<'pending' | 'return' | 'consume'>>(['pending', 'return', 'consume']);
const loading = ref(false);
const result = ref<any>({ queryBegin: {}, items: {} });
const fromOverride = ref<string | null>(null);
const queryBeginStr = computed(() => {
  const qb = result.value?.queryBegin || {};
  const parts = Object.entries(qb).map(([k, v]) => `${k}: ${v}`);
  return parts.length ? parts.join(' | ') : '';
});
const hasAnyResult = computed(() => {
  const it = result.value?.items || {};
  return Boolean(it.pending?.count || it.return?.count || it.consume?.count);
});

const pendingCols = [
  { title: '订单号', key: 'orderNo' },
  { title: '唯一码', key: 'rfid' },
  { title: '名称', key: 'name' },
  { title: '时间', key: 'eventTime' }
];
const returnCols = [
  { title: '订单号', key: 'orderNo' },
  { title: '唯一码', key: 'rfid' },
  { title: '时间', key: 'eventTime' }
];
const consumeCols = [
  { title: '唯一码', key: 'rfid' },
  { title: '类型', key: 'type' },
  { title: '商品编码', key: 'code' },
  { title: '时间', key: 'creat_time' }
];

async function loadCursors() {
  const { data, error } = await getViewCursors();
  if (!error) cursors.value = (data as any) || {};
}

async function handleTrigger() {
  if (!selected.value || selected.value.length === 0) {
    message.warning('请至少选择一个视图类型');
    return;
  }
  loading.value = true;
  try {
    const payload: any = { types: selected.value };
    if (fromOverride.value) payload.from = fromOverride.value;
    const { data, error, msg } = await triggerViewFetch(payload);
    if ((data as any)?.items) result.value = data as any;
    if (error) {
      message.error(msg || '触发失败');
      return;
    }
    message.success('拉取完成');
    loadCursors();
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadCursors();
});
</script>

<style scoped>
.font-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
</style>
