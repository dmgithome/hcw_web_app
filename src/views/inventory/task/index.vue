<template>
  <div class="p-4">
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFields"
      :date-config="{
        type: 'datetimerange',
        shortcuts: true,
        shortcutsList: rangeShortcuts,
        actions: ['confirm'],
        disabledDate: disableFutureDateTime
      }"
      class="transparent-card"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template #extra-actions>
        <n-button type="primary" size="medium" @click="openCreateModal">新建盘点任务</n-button>
      </template>
    </record-query-header-v2>

    <div class="mt-4 transparent-table">
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
    </div>

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />

    <!-- 新建盘点任务弹窗 -->
    <n-modal v-model:show="showCreateModal">
      <n-card title="新建库存盘点任务" style="width: 600px" :bordered="false" closable @close="showCreateModal = false">
        <n-form :model="createForm" label-placement="left" label-width="90">
          <n-form-item label="任务ID">
            <n-input :value="previewTaskId" disabled placeholder="创建后自动生成" />
          </n-form-item>
          <n-form-item label="任务名称">
            <n-input v-model:value="createForm.taskName" maxlength="50" show-count placeholder="选填，便于识别任务" />
          </n-form-item>
          <n-form-item label="盘点地点">
            <n-transfer
              v-model:value="createForm.operatingRoomIDs"
              :options="operatingRoomTransferOptions"
              source-filterable
              target-filterable
              style="height: 240px"
            />
          </n-form-item>
          <n-form-item label="库存状态">
            <n-select
              v-model:value="createForm.inventoryStatusList"
              :options="inventoryStatusOptions"
              multiple
              placeholder="默认为在库/取用/消耗退回"
            />
          </n-form-item>
          <n-form-item label="备注">
            <n-input
              v-model:value="createForm.remark"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 4 }"
              placeholder="可选"
            />
          </n-form-item>
        </n-form>
        <template #footer>
          <div style="text-align: right">
            <n-button @click="showCreateModal = false">取消</n-button>
            <n-button type="primary" class="ml-2" :loading="creatingTask" @click="handleCreateTask">创建</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>

    <!-- 盘点任务详情抽屉（全屏） -->
    <n-drawer v-model:show="showDetailDrawer" style="width: 100%" placement="right" :auto-focus="false">
      <n-drawer-content>
        <template #header>
          <div class="flex items-center gap-4">
            <img
              src="/highvalue/returnhome.png"
              style="width: 48px; height: 48px; cursor: pointer"
              @click="showDetailDrawer = false"
            />
            <span class="text-lg font-semibold">盘点任务详情</span>
            <n-tag v-if="detailTask" :type="statusTypeMap[detailTask.status]" size="small" round>
              {{ statusLabelMap[detailTask.status] }}
            </n-tag>
          </div>
        </template>
        <div v-if="detailTask" class="detail-content">
          <!-- 可折叠的任务信息和汇总 -->
          <n-collapse :default-expanded-names="['task-info', 'summary']" class="mb-4">
            <!-- 任务信息卡片 -->
            <n-collapse-item title="任务信息" name="task-info">
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">任务ID</span>
                  <span class="info-value highlight">{{ detailTask.taskId }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">任务名称</span>
                  <span class="info-value">{{ detailTask.taskName || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">盘点地点</span>
                  <n-tooltip
                    v-if="detailTask.operatingRoomNames && detailTask.operatingRoomNames.split(/[,，、]/).length > 2"
                  >
                    <template #trigger>
                      <span class="info-value clickable">{{ formatLocations(detailTask.operatingRoomNames) }}</span>
                    </template>
                    {{ detailTask.operatingRoomNames }}
                  </n-tooltip>
                  <span v-else class="info-value">{{ detailTask.operatingRoomNames || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">创建人</span>
                  <span class="info-value">{{ detailTask.createdByName || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">创建时间</span>
                  <span class="info-value">{{ detailTask.created_at || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">执行时段</span>
                  <span class="info-value">
                    {{ detailTask.startTime || '未开始' }} ~ {{ detailTask.endTime || '进行中' }}
                  </span>
                </div>
              </div>
            </n-collapse-item>

            <!-- 盘点汇总 -->
            <n-collapse-item title="盘点汇总" name="summary">
              <div class="summary-stats">
                <div class="stat-item">
                  <div class="stat-value">{{ detailSummary?.plannedCount || 0 }}</div>
                  <div class="stat-label">计划盘点</div>
                </div>
                <div class="stat-item info">
                  <div class="stat-value">{{ detailSummary?.scannedCount || 0 }}</div>
                  <div class="stat-label">已盘数量</div>
                </div>
                <div class="stat-item success">
                  <div class="stat-value">{{ detailSummary?.normalCount || 0 }}</div>
                  <div class="stat-label">正常</div>
                </div>
                <div class="stat-item warning">
                  <div class="stat-value">{{ detailSummary?.missingCount || 0 }}</div>
                  <div class="stat-label">缺失</div>
                </div>
                <div class="stat-item error">
                  <div class="stat-value">{{ detailSummary?.surplusCount || 0 }}</div>
                  <div class="stat-label">盈余</div>
                </div>
              </div>
              <n-progress
                type="line"
                :percentage="calcDetailProgress"
                :height="28"
                :border-radius="6"
                indicator-placement="inside"
                class="mt-4"
              />
            </n-collapse-item>
          </n-collapse>

          <!-- 明细筛选与表格 -->
          <n-card size="small" title="盘点明细">
            <template #header-extra>
              <div class="flex flex-wrap gap-2 items-center">
                <n-input
                  v-model:value="detailKeyword"
                  size="small"
                  placeholder="唯一码/子码/名称/规格/企业"
                  clearable
                  style="width: 200px"
                  @keyup.enter="handleDetailFilterChange"
                  @clear="handleDetailFilterChange"
                />
                <n-select
                  v-model:value="detailCheckStatus"
                  :options="detailStatusOptions"
                  size="small"
                  filterable
                  placeholder="盘点结果"
                  style="width: 120px"
                  @update:value="handleDetailFilterChange"
                />
                <n-select
                  v-model:value="detailScanStatus"
                  :options="detailScanStatusOptions"
                  size="small"
                  filterable
                  placeholder="扫描状态"
                  style="width: 100px"
                  @update:value="handleDetailFilterChange"
                />
                <n-select
                  v-model:value="detailSnapshotStatus"
                  :options="detailInventoryStatusOptions"
                  size="small"
                  filterable
                  placeholder="快照状态"
                  style="width: 110px"
                  @update:value="handleDetailFilterChange"
                />
                <n-select
                  v-model:value="detailLatestStatus"
                  :options="detailInventoryStatusOptions"
                  size="small"
                  filterable
                  placeholder="最新状态"
                  style="width: 110px"
                  @update:value="handleDetailFilterChange"
                />
                <n-select
                  v-model:value="detailLocationId"
                  :options="detailLocationOptions"
                  size="small"
                  filterable
                  placeholder="地点"
                  style="width: 140px"
                  @update:value="handleDetailFilterChange"
                />
                <n-button
                  size="small"
                  :type="detailStatusMismatch ? 'warning' : 'default'"
                  @click="toggleStatusMismatch"
                >
                  {{ detailStatusMismatch ? '状态不一致 ✓' : '比对状态' }}
                </n-button>
                <n-button size="small" @click="handleDetailFilterChange">搜索</n-button>
                <n-button size="small" @click="resetDetailFilter">重置</n-button>
                <n-button size="small" type="primary" @click="loadDetail">刷新</n-button>
                <n-button size="small" :loading="exportLoading" @click="handleExport">导出</n-button>
              </div>
            </template>
            <n-data-table
              :loading="detailLoading"
              :columns="detailColumns"
              :data="detailItems"
              :virtual-scroll="true"
              :max-height="'45vh'"
            />
            <TablePaginate
              v-if="!detailStatusMismatch"
              class="mt-4"
              :total="detailPagination.total"
              :page-size="detailPagination.pagesize"
              :current-page="detailPagination.page"
              @page-change="handleDetailPageChange"
            />
          </n-card>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <n-button v-if="detailTask?.status === 'draft'" type="primary" @click="handleDetailChangeStatus('running')">
              开始盘点
            </n-button>
            <n-button
              v-if="detailTask?.status === 'running'"
              type="warning"
              @click="handleDetailChangeStatus('review')"
            >
              结束采集
            </n-button>
            <n-button v-if="detailTask?.status === 'review'" type="success" @click="handleDetailChangeStatus('closed')">
              完成盘点
            </n-button>
            <n-button
              v-if="detailTask?.status === 'draft' || detailTask?.status === 'running'"
              type="error"
              @click="handleDetailChangeStatus('canceled')"
            >
              作废
            </n-button>
          </div>
        </template>
      </n-drawer-content>
    </n-drawer>

    <!-- 差异标记弹窗 -->
    <n-modal v-model:show="showDiffModal">
      <n-card title="差异标记" style="width: 420px" :bordered="false" closable @close="showDiffModal = false">
        <n-form :model="diffForm" label-placement="left" label-width="80">
          <n-form-item label="耗材">
            <span>{{ currentDiffRow?.name }} ({{ currentDiffRow?.code }})</span>
          </n-form-item>
          <n-form-item label="盘点结果">
            <n-tag :type="checkStatusMap[currentDiffRow?.checkStatus]?.type" size="small">
              {{ checkStatusMap[currentDiffRow?.checkStatus]?.label }}
            </n-tag>
          </n-form-item>
          <n-form-item label="差异标记">
            <n-radio-group v-model:value="diffForm.diffMark">
              <n-radio value="none">不处理</n-radio>
              <n-radio value="profit">盘盈</n-radio>
              <n-radio value="loss">盘亏</n-radio>
            </n-radio-group>
          </n-form-item>
          <n-form-item label="备注">
            <n-input
              v-model:value="diffForm.diffRemark"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 4 }"
              placeholder="填写差异原因说明"
            />
          </n-form-item>
        </n-form>
        <template #footer>
          <div style="text-align: right">
            <n-button @click="showDiffModal = false">取消</n-button>
            <n-button type="primary" class="ml-2" @click="handleMarkDiff">确认</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="tsx">
import { ref, onMounted, h, computed } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import {
  NButton,
  NTag,
  NModal,
  NCard,
  NForm,
  NFormItem,
  NInput,
  NSelect,
  NTransfer,
  NTooltip,
  NProgress,
  NDrawer,
  NDrawerContent,
  NRadio,
  NRadioGroup,
  NCollapse,
  NCollapseItem,
  useDialog,
  useMessage
} from 'naive-ui';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import {
  fetchInventoryTaskList,
  fetchInventoryTaskDetail,
  markInventoryTaskDiff,
  exportInventoryTaskDetailExcel,
  type InventoryTaskListItem,
  type InventoryTaskStatus,
  type InventoryTaskSummary,
  startInventoryTask,
  toReviewInventoryTask,
  closeInventoryTask,
  cancelInventoryTask,
  createInventoryTask
} from '@/service/api/inventoryTask';
import { listLocations } from '@/service/api/locations';

type DateRange = [number, number] | null;

interface SearchParams {
  keyword: string;
  statusList: InventoryTaskStatus[];
  date: DateRange;
  page: number;
  pagesize: number;
}

const ALL_STATUS: InventoryTaskStatus[] = ['draft', 'running', 'review', 'closed', 'canceled'];

const statusOptions = [
  { label: '全部', value: 'ALL' },
  { label: '未开始', value: 'draft' },
  { label: '进行中', value: 'running' },
  { label: '复核中', value: 'review' },
  { label: '已完成', value: 'closed' },
  { label: '已取消', value: 'canceled' }
];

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

const dialog = useDialog();
const message = useMessage();

const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const searchParams = ref<SearchParams>({
  keyword: '',
  statusList: ALL_STATUS.slice(),
  date: null,
  page: 1,
  pagesize: paginateSize
});

// 处理状态筛选变更（需要在headerFields之前定义）
function handleStatusChange(vals: any[]) {
  const v = Array.isArray(vals) ? vals.slice() : [];
  if (v.includes('ALL')) {
    searchParams.value.statusList = ALL_STATUS.slice();
  } else if (v.length === 0) {
    searchParams.value.statusList = ALL_STATUS.slice();
  } else {
    searchParams.value.statusList = v as InventoryTaskStatus[];
  }
}

const headerFields = [
  { label: '任务ID/名称', prop: 'keyword', type: 'input', lg: 4 },
  {
    label: '任务状态',
    prop: 'statusList',
    type: 'select',
    options: statusOptions as any,
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 4,
    onUpdateValue: (vals: any[]) => handleStatusChange(vals)
  },
  {
    label: '创建时间',
    prop: 'date',
    type: 'datetimerange',
    lg: 6
  }
];

// 禁用未来时间
const disableFutureDateTime = (ts: number) => ts > Date.now();

// 快捷时间选项
const rangeShortcuts = [
  {
    label: '近24小时',
    value: () => [dayjs().subtract(24, 'hour').valueOf(), dayjs().valueOf()]
  },
  {
    label: '今天',
    value: () => [dayjs().startOf('day').valueOf(), dayjs().endOf('day').valueOf()]
  },
  {
    label: '昨天',
    value: () => [
      dayjs().subtract(1, 'day').startOf('day').valueOf(),
      dayjs().subtract(1, 'day').endOf('day').valueOf()
    ]
  },
  {
    label: '近7天',
    value: () => [dayjs().subtract(6, 'day').startOf('day').valueOf(), dayjs().endOf('day').valueOf()]
  },
  {
    label: '本月',
    value: () => [dayjs().startOf('month').valueOf(), dayjs().endOf('month').valueOf()]
  }
];

const tableData = ref<InventoryTaskListItem[]>();

// 创建任务弹窗相关状态
const showCreateModal = ref(false);
const creatingTask = ref(false);
const operatingRoomOptions = ref<{ label: string; value: number }[]>([]);
const inventoryStatusOptions = [
  { label: '在库', value: 'inStock' },
  { label: '取用', value: 'taken' },
  { label: '已消耗', value: 'consumed' },
  { label: '消耗退回', value: 'usedReturn' }
];

const operatingRoomTransferOptions = computed(() =>
  operatingRoomOptions.value.map(item => ({
    label: item.label,
    value: item.value
  }))
);

const previewTaskId = computed(() => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `PD${y}${m}${d}???`;
});

const createForm = ref<{
  taskName: string;
  operatingRoomIDs: number[];
  inventoryStatusList: string[];
  remark: string;
}>({
  taskName: '',
  operatingRoomIDs: [],
  inventoryStatusList: ['inStock', 'taken', 'usedReturn'],
  remark: ''
});

// 格式化地点显示
const formatLocations = (names: string | null | undefined) => {
  if (!names) return '-';
  const arr = names.split(/[,，、]/);
  if (arr.length === 1) return arr[0];
  if (arr.length <= 2) return arr.join('、');
  return `${arr[0]} 等${arr.length}个`;
};

// 计算进度百分比
const calcProgress = (scanned: number | undefined, planned: number | undefined) => {
  if (!planned || planned === 0) return 0;
  return Math.round(((scanned || 0) / planned) * 100);
};

// 详情抽屉相关状态
const showDetailDrawer = ref(false);
const detailTask = ref<InventoryTaskListItem | null>(null);
const detailSummary = ref<InventoryTaskSummary | null>(null);
const detailItems = ref<any[]>([]);
const detailPagination = ref({ page: 1, pagesize: 20, total: 0 });
const detailLoading = ref(false);

// 详情筛选条件
const detailKeyword = ref('');
const detailCheckStatus = ref<'ALL' | 'normal' | 'missingData' | 'overData'>('ALL');
const detailScanStatus = ref<'ALL' | 'scanned' | 'notScanned'>('ALL');
const detailSnapshotStatus = ref<'ALL' | string>('ALL');
const detailLatestStatus = ref<'ALL' | string>('ALL');
const detailLocationId = ref<'ALL' | number>('ALL');
const detailStatusMismatch = ref(false); // 是否只显示状态不一致的明细

// 切换状态比对筛选
function toggleStatusMismatch() {
  detailStatusMismatch.value = !detailStatusMismatch.value;
  detailPagination.value.page = 1;
  loadDetail();
}

const detailStatusOptions = [
  { label: '全部结果', value: 'ALL' },
  { label: '正常', value: 'normal' },
  { label: '缺失', value: 'missingData' },
  { label: '盈余', value: 'overData' }
];

const detailScanStatusOptions = [
  { label: '全部', value: 'ALL' },
  { label: '已扫', value: 'scanned' },
  { label: '未扫', value: 'notScanned' }
];

const detailInventoryStatusOptions = [
  { label: '全部', value: 'ALL' },
  { label: '在库', value: 'inStock' },
  { label: '取用', value: 'taken' },
  { label: '消耗退回', value: 'usedReturn' },
  { label: '已消耗', value: 'consumed' }
];

const detailLocationOptions = computed(() => [
  { label: '全部地点', value: 'ALL' as any },
  ...operatingRoomOptions.value
]);

const exportLoading = ref(false);

// 重置详情筛选条件
function resetDetailFilter() {
  detailKeyword.value = '';
  detailCheckStatus.value = 'ALL';
  detailScanStatus.value = 'ALL';
  detailSnapshotStatus.value = 'ALL';
  detailLatestStatus.value = 'ALL';
  detailLocationId.value = 'ALL';
  detailStatusMismatch.value = false;
  detailPagination.value.page = 1;
  loadDetail();
}

const calcDetailProgress = computed(() => {
  if (!detailSummary.value?.plannedCount) return 0;
  // 进度条口径：正常 / 计划
  return Math.round(((detailSummary.value.normalCount || 0) / detailSummary.value.plannedCount) * 100);
});

// 库存状态映射（后端返回驼峰格式）
const inventoryStatusMap: Record<string, { label: string; type: 'info' | 'success' | 'warning' | 'error' }> = {
  inStock: { label: '在库', type: 'success' },
  taken: { label: '取用', type: 'warning' },
  usedReturn: { label: '消耗退回', type: 'info' },
  consumed: { label: '已消耗', type: 'error' }
};

// 扫描状态映射
const scanStatusMap: Record<string, { label: string; type: 'default' | 'info' }> = {
  notScanned: { label: '未扫', type: 'default' },
  scanned: { label: '已扫', type: 'info' }
};

// 盘点结果映射
const checkStatusMap: Record<string, { label: string; type: 'success' | 'warning' | 'error' }> = {
  normal: { label: '正常', type: 'success' },
  missingData: { label: '缺失', type: 'warning' },
  overData: { label: '盈余', type: 'error' }
};

// 差异标记映射
const diffMarkMap: Record<string, { label: string; type: 'default' | 'success' | 'error' }> = {
  none: { label: '不处理', type: 'default' },
  profit: { label: '盘盈', type: 'success' },
  loss: { label: '盘亏', type: 'error' }
};

// 差异标记弹窗
const showDiffModal = ref(false);
const currentDiffRow = ref<any>(null);
const diffForm = ref({ diffMark: 'none' as 'none' | 'profit' | 'loss', diffRemark: '' });

function openDiffModal(row: any) {
  currentDiffRow.value = row;
  diffForm.value = {
    diffMark: row.diffMark || 'none',
    diffRemark: row.diffRemark || ''
  };
  showDiffModal.value = true;
}

async function handleMarkDiff() {
  if (!currentDiffRow.value || !detailTask.value) return;
  const { error } = await markInventoryTaskDiff({
    taskId: detailTask.value.taskId,
    items: [
      { detailId: currentDiffRow.value.id, diffMark: diffForm.value.diffMark, diffRemark: diffForm.value.diffRemark }
    ]
  });
  if (error) {
    // 全局拦截器已显示错误消息，此处仅做逻辑处理
    return;
  }
  message.success('标记成功');
  showDiffModal.value = false;
  loadDetail();
}

// 明细表列定义（使用computed以便根据任务状态动态显示操作列）
const detailColumns = computed<DataTableColumns<any>>(() => {
  const cols: DataTableColumns<any> = [
    {
      title: () => createTableHeader('序号'),
      key: 'index',
      width: 50,
      resizable: true,
      render: (_: any, i: number) => i + 1
    },
    { title: () => createTableHeader('唯一码'), key: 'rfid', width: 140, resizable: true, ellipsis: { tooltip: true } },
    { title: () => createTableHeader('子码'), key: 'code', width: 100, resizable: true },
    { title: () => createTableHeader('名称'), key: 'name', width: 120, resizable: true, ellipsis: { tooltip: true } },
    { title: () => createTableHeader('规格'), key: 'spec', width: 100, resizable: true, ellipsis: { tooltip: true } },
    {
      title: () => createTableHeader('生产企业'),
      key: 'manufacturer',
      width: 120,
      resizable: true,
      ellipsis: { tooltip: true }
    },
    {
      title: () => createTableHeader('地点'),
      key: 'operatingRoomName',
      width: 100,
      resizable: true,
      ellipsis: { tooltip: true }
    },
    {
      title: () => createTableHeader('快照状态'),
      key: 'snapshotStatus',
      width: 90,
      resizable: true,
      render: row => {
        const item = inventoryStatusMap[row.snapshotStatus];
        return item ? h(NTag, { type: item.type, size: 'small' }, { default: () => item.label }) : '-';
      }
    },
    {
      title: () => createTableHeader('取用人'),
      key: 'lastTakeOperatorName',
      width: 80,
      resizable: true,
      ellipsis: { tooltip: true },
      render: row => row.lastTakeOperatorName || '-'
    },
    {
      title: () => createTableHeader('取用时间'),
      key: 'lastTakeTime',
      width: 140,
      resizable: true,
      render: row => row.lastTakeTime || '-'
    },
    {
      title: () => createTableHeader('最新状态'),
      key: 'latestStatus',
      width: 90,
      resizable: true,
      render: row => {
        const item = inventoryStatusMap[row.latestStatus];
        return item ? h(NTag, { type: item.type, size: 'small' }, { default: () => item.label }) : '-';
      }
    },
    {
      title: () => createTableHeader('扫描'),
      key: 'scanStatus',
      width: 70,
      resizable: true,
      render: row => {
        const item = scanStatusMap[row.scanStatus];
        return item ? h(NTag, { type: item.type, size: 'small' }, { default: () => item.label }) : '-';
      }
    },
    {
      title: () => createTableHeader('盘点结果'),
      key: 'checkStatus',
      width: 80,
      resizable: true,
      render: row => {
        const item = checkStatusMap[row.checkStatus];
        return item ? h(NTag, { type: item.type, size: 'small' }, { default: () => item.label }) : '-';
      }
    }
  ];

  // review状态下显示差异标记列和操作列
  if (detailTask.value?.status === 'review') {
    cols.push({
      title: () => createTableHeader('差异标记'),
      key: 'diffMark',
      width: 80,
      resizable: true,
      render: row => {
        if (row.checkStatus === 'normal') return '-';
        const item = diffMarkMap[row.diffMark];
        return item ? h(NTag, { type: item.type, size: 'small' }, { default: () => item.label }) : '-';
      }
    });
    cols.push({
      title: () => createTableHeader('操作'),
      key: 'actions',
      width: 80,
      render: row => {
        if (row.checkStatus === 'normal') return '-';
        return h(
          NButton,
          { size: 'small', type: 'primary', text: true, onClick: () => openDiffModal(row) },
          { default: () => '标记' }
        );
      }
    });
  }

  // closed状态下只显示差异标记列（只读）
  if (detailTask.value?.status === 'closed') {
    cols.push({
      title: () => createTableHeader('差异标记'),
      key: 'diffMark',
      width: 80,
      resizable: true,
      render: row => {
        if (row.checkStatus === 'normal') return '-';
        const item = diffMarkMap[row.diffMark];
        return item ? h(NTag, { type: item.type, size: 'small' }, { default: () => item.label }) : '-';
      }
    });
    cols.push({
      title: () => createTableHeader('备注'),
      key: 'diffRemark',
      width: 120,
      resizable: true,
      ellipsis: { tooltip: true },
      render: row => row.diffRemark || '-'
    });
  }

  return cols;
});

// 打开详情抽屉
async function goToDetail(row: InventoryTaskListItem) {
  await ensureOperatingRoomOptions();
  detailTask.value = row;
  // 重置所有筛选条件
  detailKeyword.value = '';
  detailCheckStatus.value = 'ALL';
  detailScanStatus.value = 'ALL';
  detailSnapshotStatus.value = 'ALL';
  detailLatestStatus.value = 'ALL';
  detailLocationId.value = 'ALL';
  detailStatusMismatch.value = false;
  detailPagination.value.page = 1;
  showDetailDrawer.value = true;
  await loadDetail();
}

// 加载详情数据
async function loadDetail() {
  if (!detailTask.value) return;
  detailLoading.value = true;
  try {
    const payload: any = {
      taskId: detailTask.value.taskId,
      page: detailPagination.value.page,
      pagesize: detailPagination.value.pagesize
    };
    // 筛选条件
    if (detailKeyword.value.trim()) payload.keyword = detailKeyword.value.trim();
    if (detailCheckStatus.value !== 'ALL') payload.checkStatus = detailCheckStatus.value;
    if (detailScanStatus.value !== 'ALL') payload.scanStatus = detailScanStatus.value;
    if (detailSnapshotStatus.value !== 'ALL') payload.snapshotStatus = detailSnapshotStatus.value;
    if (detailLatestStatus.value !== 'ALL') payload.latestStatus = detailLatestStatus.value;
    if (detailLocationId.value !== 'ALL') payload.operatingRoomID = detailLocationId.value;
    if (detailStatusMismatch.value) payload.statusCompareMode = 'mismatch';

    const { data, error } = await fetchInventoryTaskDetail(payload);
    if (error || !data) {
      detailItems.value = [];
      return;
    }
    const result = data as any;
    const taskData = result.task;
    const detailTotal = result.detail?.total || 0;
    // eslint-disable-next-line require-atomic-updates
    if (taskData) detailTask.value = taskData;
    detailSummary.value = result.summary || null;
    const items = result.detail?.items || [];
    detailItems.value = items;
    // eslint-disable-next-line require-atomic-updates
    detailPagination.value.total = detailTotal;
  } finally {
    detailLoading.value = false;
  }
}

function handleDetailFilterChange() {
  detailPagination.value.page = 1;
  loadDetail();
}

function handleDetailPageChange(newPage: number) {
  detailPagination.value.page = newPage;
  loadDetail();
}

async function handleExport() {
  if (!detailTask.value) return;
  exportLoading.value = true;
  try {
    const params: any = { taskId: detailTask.value.taskId };
    if (detailKeyword.value.trim()) params.keyword = detailKeyword.value.trim();
    if (detailCheckStatus.value !== 'ALL') params.checkStatus = detailCheckStatus.value;
    if (detailScanStatus.value !== 'ALL') params.scanStatus = detailScanStatus.value;
    if (detailSnapshotStatus.value !== 'ALL') params.snapshotStatus = detailSnapshotStatus.value;
    if (detailLatestStatus.value !== 'ALL') params.latestStatus = detailLatestStatus.value;
    if (detailLocationId.value !== 'ALL') params.operatingRoomID = detailLocationId.value;
    if (detailStatusMismatch.value) params.statusCompareMode = 'mismatch';
    await exportInventoryTaskDetailExcel(params);
  } finally {
    exportLoading.value = false;
  }
}

function handleDetailChangeStatus(target: InventoryTaskStatus) {
  if (!detailTask.value) return;
  const textMap: Record<InventoryTaskStatus, string> = {
    draft: '未开始',
    running: '开始盘点',
    review: '结束采集，进入复核',
    closed: '完成盘点',
    canceled: '作废任务'
  };

  dialog.warning({
    title: '状态变更确认',
    content: `是否将任务「${detailTask.value.taskId}」状态变更为「${statusLabelMap[target]}」？`,
    positiveText: '确认',
    negativeText: '取消',
    onPositiveClick: async () => {
      const payload = { taskId: detailTask.value!.taskId };
      let res;
      if (target === 'running') res = await startInventoryTask(payload);
      else if (target === 'review') res = await toReviewInventoryTask(payload);
      else if (target === 'closed') res = await closeInventoryTask(payload);
      else if (target === 'canceled') res = await cancelInventoryTask(payload);
      else return;

      if (res.error) {
        // 全局拦截器已显示错误消息，此处仅做逻辑处理
        return;
      }
      message.success(`${textMap[target]}成功`);
      await loadDetail();
      loadData();
    }
  });
}

// 处理任务状态变更（使用function声明以支持提升）
function handleChangeStatus(row: InventoryTaskListItem, target: InventoryTaskStatus) {
  const textMap: Record<InventoryTaskStatus, string> = {
    draft: '未开始',
    running: '开始盘点',
    review: '结束采集，进入复核',
    closed: '完成盘点',
    canceled: '作废任务'
  };

  dialog.warning({
    title: '状态变更确认',
    content: `是否将任务「${row.taskId}」状态变更为「${statusLabelMap[target]}」？`,
    positiveText: '确认',
    negativeText: '取消',
    onPositiveClick: async () => {
      const payload = { taskId: row.taskId };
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
        // 全局拦截器已显示错误消息，此处仅做逻辑处理
        return;
      }
      message.success(`${textMap[target]}成功`);
      loadData();
    }
  });
}

const columns: DataTableColumns<InventoryTaskListItem> = [
  {
    title: () => createTableHeader('任务ID'),
    key: 'taskId',
    width: 160,
    render: row => h('span', { style: 'font-family: monospace; font-weight: 600; color: #18a058;' }, row.taskId || '-')
  },
  {
    title: () => createTableHeader('状态'),
    key: 'status',
    width: 90,
    render: row =>
      h(
        NTag,
        { type: statusTypeMap[row.status], size: 'small', round: true },
        { default: () => statusLabelMap[row.status] ?? row.status }
      )
  },
  {
    title: () => createTableHeader('盘点地点'),
    key: 'operatingRoomNames',
    width: 140,
    ellipsis: {
      tooltip: true
    },
    render: row => {
      const formatted = formatLocations(row.operatingRoomNames);
      const full = row.operatingRoomNames || '-';
      if (formatted === full) {
        return formatted;
      }
      return h(
        NTooltip,
        { trigger: 'hover' },
        {
          trigger: () => h('span', { style: 'cursor: pointer;' }, formatted),
          default: () => full
        }
      );
    }
  },
  {
    title: () => createTableHeader('盘点进度'),
    key: 'progress',
    width: 200,
    render: row => {
      const planned = row.plannedCount || 0;
      const normal = row.normalCount || 0;
      const missing = row.missingCount || 0;
      const surplus = row.surplusCount || 0;
      // 进度条口径：正常 / 计划
      const percent = calcProgress(normal, planned);

      return h('div', { style: 'width: 100%;' }, [
        h(NProgress, {
          type: 'line',
          percentage: percent,
          height: 16,
          borderRadius: 4,
          fillBorderRadius: 4,
          indicatorPlacement: 'inside',
          status: percent >= 100 ? 'success' : 'default'
        }),
        h(
          'div',
          { style: 'font-size: 11px; color: rgba(255,255,255,0.6); margin-top: 2px; display: flex; gap: 8px;' },
          [
            // 文案同样用 正常/计划，避免和"已盘数量(含盈余)"混淆
            h('span', `${normal}/${planned}`),
            normal > 0 ? h('span', { style: 'color: #18a058;' }, `正常:${normal}`) : null,
            missing > 0 ? h('span', { style: 'color: #f0a020;' }, `缺失:${missing}`) : null,
            surplus > 0 ? h('span', { style: 'color: #d03050;' }, `盈余:${surplus}`) : null
          ].filter(Boolean)
        )
      ]);
    }
  },
  {
    title: () => createTableHeader('任务名称'),
    key: 'taskName',
    width: 150,
    ellipsis: { tooltip: true },
    render: row => row.taskName || '-'
  },
  {
    title: () => createTableHeader('创建时间'),
    key: 'created_at',
    width: 160
  },
  {
    title: () => createTableHeader('执行时段'),
    key: 'timeRange',
    width: 180,
    render: row => {
      const start = row.startTime ? row.startTime.substring(5, 16) : '-';
      const end = row.endTime ? row.endTime.substring(5, 16) : '进行中';
      return `${start} ~ ${end}`;
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    width: 240,
    fixed: 'right',
    render: row => {
      const buttons: any[] = [];

      buttons.push(
        h(
          NButton,
          {
            size: 'small',
            tertiary: true,
            onClick: () => goToDetail(row)
          },
          { default: () => '详情' }
        )
      );

      if (row.status === 'draft') {
        buttons.push(
          h(
            NButton,
            {
              size: 'small',
              type: 'primary',
              tertiary: true,
              onClick: () => handleChangeStatus(row, 'running')
            },
            { default: () => '开始' }
          )
        );
      }
      if (row.status === 'running') {
        buttons.push(
          h(
            NButton,
            {
              size: 'small',
              type: 'warning',
              tertiary: true,
              onClick: () => handleChangeStatus(row, 'review')
            },
            { default: () => '结束采集' }
          )
        );
      }
      if (row.status === 'review') {
        buttons.push(
          h(
            NButton,
            {
              size: 'small',
              type: 'success',
              tertiary: true,
              onClick: () => handleChangeStatus(row, 'closed')
            },
            { default: () => '完成' }
          )
        );
      }
      if (row.status === 'draft' || row.status === 'running') {
        buttons.push(
          h(
            NButton,
            {
              size: 'small',
              type: 'error',
              tertiary: true,
              onClick: () => handleChangeStatus(row, 'canceled')
            },
            { default: () => '作废' }
          )
        );
      }

      return h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;' }, buttons);
    }
  }
];

const buildListPayload = () => {
  const payload: any = {
    page: pagination.value.currentPage,
    pagesize: pagination.value.pageSize
  };

  if (searchParams.value.keyword && searchParams.value.keyword.trim()) {
    payload.keyword = searchParams.value.keyword.trim();
  }

  if (Array.isArray(searchParams.value.statusList) && searchParams.value.statusList.length > 0) {
    payload.statusList = searchParams.value.statusList;
  }

  if (searchParams.value.date) {
    const [start, end] = searchParams.value.date;
    const format = (ts: number) => {
      const d = new Date(ts);
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      const y = d.getFullYear();
      const m = pad(d.getMonth() + 1);
      const dd = pad(d.getDate());
      const hh = pad(d.getHours());
      const mm = pad(d.getMinutes());
      const ss = pad(d.getSeconds());
      return `${y}-${m}-${dd} ${hh}:${mm}:${ss}`;
    };
    payload.dateRange = [format(start), format(end)];
  }

  return payload;
};

async function loadData() {
  const payload = buildListPayload();
  const { data, error } = await fetchInventoryTaskList(payload);
  if (error) {
    tableData.value = [];
    pagination.value.totalItems = 0;
    return;
  }
  tableData.value = data?.items || [];
  pagination.value.totalItems = data?.total || 0;
}

async function ensureOperatingRoomOptions() {
  if (operatingRoomOptions.value.length > 0) return;
  const { data, error } = await listLocations({ is_active: 1 });
  if (error) {
    // 全局拦截器已显示错误消息，此处仅做逻辑处理
    return;
  }
  const raw = (data as any)?.items || (data as any)?.data?.items || (data as any) || [];
  const options = raw.map((item: any) => ({
    label: item.name,
    value: item.id
  }));
  // eslint-disable-next-line require-atomic-updates
  operatingRoomOptions.value = options;
}

const openCreateModal = async () => {
  await ensureOperatingRoomOptions();
  showCreateModal.value = true;
};

const resetCreateForm = () => {
  createForm.value = {
    taskName: '',
    operatingRoomIDs: [],
    inventoryStatusList: ['inStock', 'taken', 'usedReturn'],
    remark: ''
  };
};

const handleCreateTask = async () => {
  if (!Array.isArray(createForm.value.operatingRoomIDs) || createForm.value.operatingRoomIDs.length === 0) {
    message.warning('请选择盘点地点');
    return;
  }
  creatingTask.value = true;
  try {
    const payload = {
      taskName: createForm.value.taskName.trim() || '',
      operatingRoomIDs: createForm.value.operatingRoomIDs,
      remark: createForm.value.remark,
      inventoryStatusList: createForm.value.inventoryStatusList
    };
    const { error } = await createInventoryTask(payload);
    if (error) {
      // 全局拦截器已显示错误消息，此处仅做逻辑处理
      return;
    }
    message.success('创建盘点任务成功');
    showCreateModal.value = false;
    resetCreateForm();
    pagination.value.currentPage = 1;
    loadData();
  } catch (_e) {
    // catch 块仅处理非API异常，API异常由全局拦截器处理
  } finally {
    creatingTask.value = false;
  }
};

const handleSearch = () => {
  pagination.value.currentPage = 1;
  loadData();
};

const handleReset = () => {
  searchParams.value = {
    keyword: '',
    statusList: ALL_STATUS.slice(),
    date: null,
    page: 1,
    pagesize: paginateSize
  };
  pagination.value.currentPage = 1;
  loadData();
};

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  loadData();
};

onMounted(() => {
  loadData();
});
</script>

<style scoped>
:deep(.n-transfer) {
  --n-header-color: transparent;
}

.detail-content {
  padding: 16px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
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

.info-value.clickable {
  cursor: pointer;
  text-decoration: underline;
  text-decoration-style: dashed;
  text-underline-offset: 2px;
}

.info-value.clickable:hover {
  color: #18a058;
}

.summary-stats {
  display: flex;
  justify-content: space-around;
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
  font-size: 24px;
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
</style>
