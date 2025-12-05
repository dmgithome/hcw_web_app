<template>
  <div class="inventory-task-detail">
    <!-- 顶部导航 -->
    <div class="detail-header">
      <n-button text @click="goBack">
        <template #icon>
          <n-icon size="20"><arrow-undo-sharp /></n-icon>
        </template>
        返回列表
      </n-button>
      <h1 class="detail-title">盘点任务详情</h1>
      <div class="header-actions">
        <n-button v-if="task?.status === 'draft'" type="primary" @click="handleChangeStatus('running')">
          开始盘点
        </n-button>
        <n-button v-if="task?.status === 'running'" type="warning" @click="handleChangeStatus('review')">
          结束采集
        </n-button>
        <n-button v-if="task?.status === 'review'" type="success" @click="handleChangeStatus('closed')">
          完成盘点
        </n-button>
        <n-button
          v-if="task?.status === 'draft' || task?.status === 'running'"
          type="error"
          @click="handleChangeStatus('canceled')"
        >
          作废
        </n-button>
      </div>
    </div>

    <!-- 任务信息卡片 -->
    <n-card class="info-card" :bordered="false">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">任务ID</span>
          <span class="info-value highlight">{{ task?.taskId || '-' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">任务状态</span>
          <n-tag :type="statusTypeMap[task?.status || 'draft']" size="small" round>
            {{ statusLabelMap[task?.status || 'draft'] }}
          </n-tag>
        </div>
        <div class="info-item">
          <span class="info-label">任务名称</span>
          <span class="info-value">{{ task?.taskName || '-' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">创建人</span>
          <span class="info-value">{{ task?.createdByName || '-' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">盘点地点</span>
          <span class="info-value">{{ formatLocations(task?.operatingRoomNames) }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">创建时间</span>
          <span class="info-value">{{ task?.created_at || '-' }}</span>
        </div>
        <div class="info-item full-width">
          <span class="info-label">执行时段</span>
          <span class="info-value">{{ task?.startTime || '未开始' }} ~ {{ task?.endTime || '进行中' }}</span>
        </div>
      </div>
    </n-card>

    <!-- 盘点汇总卡片 -->
    <n-card class="summary-card" title="盘点汇总" :bordered="false">
      <div class="summary-stats">
        <div class="stat-item">
          <div class="stat-value">{{ summary?.plannedCount || 0 }}</div>
          <div class="stat-label">计划盘点</div>
        </div>
        <div class="stat-item info">
          <div class="stat-value">{{ summary?.scannedCount || 0 }}</div>
          <div class="stat-label">已盘数量</div>
          <div class="stat-percent">{{ calcPercent(summary?.scannedCount, summary?.plannedCount) }}</div>
        </div>
        <div class="stat-item success">
          <div class="stat-value">{{ summary?.normalCount || 0 }}</div>
          <div class="stat-label">正常</div>
          <div class="stat-percent">{{ calcPercent(summary?.normalCount, summary?.scannedCount) }}</div>
        </div>
        <div class="stat-item warning">
          <div class="stat-value">{{ summary?.missingCount || 0 }}</div>
          <div class="stat-label">缺失</div>
          <div class="stat-percent">{{ calcPercent(summary?.missingCount, summary?.scannedCount) }}</div>
        </div>
        <div class="stat-item error">
          <div class="stat-value">{{ summary?.surplusCount || 0 }}</div>
          <div class="stat-label">盈余</div>
          <div class="stat-percent">{{ calcPercent(summary?.surplusCount, summary?.scannedCount) }}</div>
        </div>
      </div>
      <div class="progress-bar">
        <n-progress
          type="line"
          :percentage="calcPercentNum(summary?.scannedCount, summary?.plannedCount)"
          :height="20"
          :border-radius="4"
          :fill-border-radius="4"
          indicator-placement="inside"
        />
      </div>
      <div v-if="task?.status === 'running'" class="refresh-hint">
        <n-icon size="14"><reload-outline /></n-icon>
        <span>PDA提交盘点数据后，请点击下方「刷新」按钮更新进度</span>
      </div>
    </n-card>

    <!-- 盘点明细 -->
    <n-card class="detail-card" title="盘点明细" :bordered="false">
      <template #header-extra>
        <div class="detail-filters">
          <n-select
            v-model:value="detailCheckStatus"
            :options="detailStatusOptions"
            size="small"
            style="width: 140px"
            @update:value="handleFilterChange"
          />
          <n-select
            v-model:value="detailLocationId"
            :options="detailLocationOptions"
            size="small"
            style="width: 180px"
            @update:value="handleFilterChange"
          />
          <n-button size="small" @click="loadDetail">刷新</n-button>
        </div>
      </template>
      <n-data-table
        :loading="detailLoading"
        :columns="detailColumns"
        :data="detailItems"
        :virtual-scroll="true"
        :max-height="'50vh'"
        :row-class-name="getRowClassName"
      />
      <div class="detail-pagination">
        <TablePaginate
          :total="detailPagination.total"
          :page-size="detailPagination.pagesize"
          :current-page="detailPagination.page"
          @page-change="handleDetailPageChange"
        />
      </div>
    </n-card>
  </div>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, h } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { DataTableColumns } from 'naive-ui';
import { NTag, NIcon, useDialog, useMessage } from 'naive-ui';
import { ArrowUndoSharp, ReloadOutline } from '@vicons/ionicons5';
import TablePaginate from '@/components/common/table-paginate.vue';
import { createTableHeader } from '@/composables/table-header';
import {
  fetchInventoryTaskDetail,
  startInventoryTask,
  toReviewInventoryTask,
  closeInventoryTask,
  cancelInventoryTask,
  type InventoryTaskListItem,
  type InventoryTaskStatus,
  type InventoryTaskSummary
} from '@/service/api/inventoryTask';
import { listLocations } from '@/service/api/locations';

const route = useRoute();
const router = useRouter();
const dialog = useDialog();
const message = useMessage();

const taskId = computed(() => route.query.taskId as string);

const statusLabelMap: Record<InventoryTaskStatus, string> = {
  draft: '未开始',
  running: '进行中',
  review: '复核中',
  closed: '已完成',
  canceled: '已取消'
};

const statusTypeMap: Record<InventoryTaskStatus, 'default' | 'success' | 'warning' | 'error' | 'info'> = {
  draft: 'default',
  running: 'warning',
  review: 'info',
  closed: 'success',
  canceled: 'error'
};

const task = ref<InventoryTaskListItem | null>(null);
const summary = ref<InventoryTaskSummary | null>(null);
const detailItems = ref<any[]>([]);
const detailLoading = ref(false);
const detailPagination = ref({ page: 1, pagesize: 20, total: 0 });
const detailCheckStatus = ref<'ALL' | 'normal' | 'missingData' | 'overData'>('ALL');
const detailLocationId = ref<'ALL' | number>('ALL');
const locationOptions = ref<{ label: string; value: number }[]>([]);

const detailStatusOptions = [
  { label: '全部结果', value: 'ALL' },
  { label: '正常', value: 'normal' },
  { label: '缺失', value: 'missingData' },
  { label: '盈余', value: 'overData' }
];

const detailLocationOptions = computed(() => [{ label: '全部地点', value: 'ALL' as any }, ...locationOptions.value]);

const checkStatusLabelMap: Record<string, string> = {
  normal: '正常',
  missingData: '缺失',
  overData: '盈余'
};

const checkStatusTypeMap: Record<string, 'success' | 'warning' | 'error'> = {
  normal: 'success',
  missingData: 'warning',
  overData: 'error'
};

const detailColumns: DataTableColumns<any> = [
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    width: 60,
    render: (_: any, i: number) => i + 1
  },
  {
    title: () => createTableHeader('唯一码'),
    key: 'rfid',
    width: 160,
    ellipsis: { tooltip: true }
  },
  {
    title: () => createTableHeader('子码'),
    key: 'code',
    width: 120
  },
  {
    title: () => createTableHeader('名称'),
    key: 'name',
    width: 150,
    ellipsis: { tooltip: true }
  },
  {
    title: () => createTableHeader('规格'),
    key: 'spec',
    width: 120,
    ellipsis: { tooltip: true }
  },
  {
    title: () => createTableHeader('地点'),
    key: 'operatingRoomName',
    width: 120,
    ellipsis: { tooltip: true }
  },
  {
    title: () => createTableHeader('库存状态'),
    key: 'latestStatus',
    width: 100,
    render: row => {
      const statusMap: Record<string, string> = {
        inStock: '在库',
        taken: '取用',
        consumed: '已消耗',
        usedReturn: '消耗退回'
      };
      return statusMap[row.latestStatus] || row.latestStatus || '-';
    }
  },
  {
    title: () => createTableHeader('盘点结果'),
    key: 'checkStatus',
    width: 100,
    render: row => {
      if (!row.checkStatus) return '-';
      return h(
        NTag,
        { type: checkStatusTypeMap[row.checkStatus], size: 'small' },
        { default: () => checkStatusLabelMap[row.checkStatus] || row.checkStatus }
      );
    }
  },
  {
    title: () => createTableHeader('差异说明'),
    key: 'diffRemark',
    width: 150,
    ellipsis: { tooltip: true },
    render: row => {
      const marks: string[] = [];
      if (row.diffMark) marks.push(row.diffMark);
      if (row.diffRemark) marks.push(row.diffRemark);
      return marks.join(' - ') || '-';
    }
  }
];

const goBack = () => {
  router.push('/inventory/task');
};

const formatLocations = (names: string | null | undefined) => {
  if (!names) return '-';
  const arr = names.split(/[,，、]/);
  if (arr.length <= 3) return names;
  return `${arr.slice(0, 2).join('、')} 等${arr.length}个地点`;
};

const calcPercent = (num: number | undefined, total: number | undefined) => {
  if (!total || !num) return '-';
  return `${Math.round((num / total) * 100)}%`;
};

const calcPercentNum = (num: number | undefined, total: number | undefined) => {
  if (!total || !num) return 0;
  return Math.round((num / total) * 100);
};

const getRowClassName = (row: any) => {
  if (row.checkStatus === 'missingData') return 'row-warning';
  if (row.checkStatus === 'overData') return 'row-error';
  return '';
};

const loadLocations = async () => {
  const { data, error } = await listLocations({ is_active: 1 });
  if (error) return;
  const raw = (data as any)?.items || (data as any)?.data?.items || (data as any) || [];
  locationOptions.value = raw.map((item: any) => ({
    label: item.name,
    value: item.id
  }));
};

const loadDetail = async () => {
  if (!taskId.value) return;
  detailLoading.value = true;
  try {
    const payload: any = {
      taskId: taskId.value,
      page: detailPagination.value.page,
      pagesize: detailPagination.value.pagesize
    };
    if (detailCheckStatus.value !== 'ALL') {
      payload.checkStatus = detailCheckStatus.value;
    }
    if (detailLocationId.value !== 'ALL') {
      payload.operatingRoomID = detailLocationId.value;
    }
    const { data, error } = await fetchInventoryTaskDetail(payload);
    if (error || !data) {
      detailItems.value = [];
      return;
    }
    const result = data as any;
    task.value = result.task || null;
    summary.value = result.summary || null;
    detailItems.value = result.detail?.items || [];
    detailPagination.value.total = result.detail?.total || 0;
    detailPagination.value.page = result.detail?.page || 1;
  } finally {
    detailLoading.value = false;
  }
};

const handleFilterChange = () => {
  detailPagination.value.page = 1;
  loadDetail();
};

const handleDetailPageChange = (newPage: number) => {
  detailPagination.value.page = newPage;
  loadDetail();
};

const handleChangeStatus = (target: InventoryTaskStatus) => {
  const textMap: Record<InventoryTaskStatus, string> = {
    draft: '未开始',
    running: '开始盘点',
    review: '结束采集，进入复核',
    closed: '完成盘点',
    canceled: '作废任务'
  };

  dialog.warning({
    title: '状态变更确认',
    content: `是否将任务「${task.value?.taskId}」状态变更为「${statusLabelMap[target]}」？`,
    positiveText: '确认',
    negativeText: '取消',
    onPositiveClick: async () => {
      const payload = { taskId: taskId.value };
      let res;
      if (target === 'running') {
        res = await startInventoryTask(payload);
      } else if (target === 'review') {
        res = await toReviewInventoryTask(payload);
      } else if (target === 'closed') {
        res = await closeInventoryTask(payload);
      } else if (target === 'canceled') {
        res = await cancelInventoryTask(payload);
      } else {
        return;
      }
      if (res.error) {
        message.error(res.error.msg || `${textMap[target]}失败`);
        return;
      }
      message.success(`${textMap[target]}成功`);
      loadDetail();
    }
  });
};

onMounted(async () => {
  if (!taskId.value) {
    message.warning('缺少任务ID参数');
    goBack();
    return;
  }
  await loadLocations();
  await loadDetail();
});
</script>

<style scoped>
.inventory-task-detail {
  padding: 16px;
  min-height: 100%;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-title {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  flex: 1;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.info-card {
  margin-bottom: 16px;
  background: rgba(255, 255, 255, 0.05);
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item.full-width {
  grid-column: span 2;
}

.info-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.info-value {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.info-value.highlight {
  font-weight: 600;
  color: #18a058;
  font-family: monospace;
}

.summary-card {
  margin-bottom: 16px;
  background: rgba(255, 255, 255, 0.05);
}

.summary-stats {
  display: flex;
  justify-content: space-around;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
  padding: 12px 24px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  min-width: 100px;
}

.stat-item.info {
  background: rgba(32, 128, 240, 0.15);
}

.stat-item.success {
  background: rgba(24, 160, 88, 0.15);
}

.stat-item.warning {
  background: rgba(240, 160, 32, 0.15);
}

.stat-item.error {
  background: rgba(208, 48, 80, 0.15);
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
}

.stat-item.info .stat-value {
  color: #2080f0;
}

.stat-item.success .stat-value {
  color: #18a058;
}

.stat-item.warning .stat-value {
  color: #f0a020;
}

.stat-item.error .stat-value {
  color: #d03050;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 4px;
}

.stat-percent {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 2px;
}

.progress-bar {
  padding: 0 20px;
}

.refresh-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;
  padding: 8px 16px;
  background: rgba(32, 128, 240, 0.1);
  border-radius: 4px;
  font-size: 13px;
  color: #2080f0;
}

.detail-card {
  background: rgba(255, 255, 255, 0.05);
}

.detail-filters {
  display: flex;
  gap: 8px;
}

.detail-pagination {
  margin-top: 16px;
}

:deep(.row-warning) {
  background: rgba(240, 160, 32, 0.1) !important;
}

:deep(.row-error) {
  background: rgba(208, 48, 80, 0.1) !important;
}
</style>
