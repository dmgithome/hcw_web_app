<template>
  <div class="flex flex-col gap-4">
    <div class="transparent-card p-4 rounded-xl flex flex-col gap-3">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
        <n-input v-model:value="filters.rfid" clearable placeholder="唯一码 / RFID" @keyup.enter="onSearch" />
        <n-input
          v-model:value="filters.consumable"
          clearable
          placeholder="耗材名称 / 子编码 / 规格"
          @keyup.enter="onSearch"
        />
        <n-input v-model:value="filters.deviceId" clearable placeholder="通道门标识" @keyup.enter="onSearch" />
        <n-input-number v-model:value="filters.batchId" clearable :show-button="false" :min="0" placeholder="批次ID" />
        <n-select
          v-if="mode === 'record'"
          v-model:value="filters.handleStatus"
          clearable
          :options="statusOptions"
          placeholder="处理状态（默认全部）"
        />
        <n-select
          v-if="mode === 'record'"
          v-model:value="filters.handlingMethod"
          clearable
          :options="GATE_HANDLING_OPTIONS"
          placeholder="处理方式"
        />
        <n-select
          v-model:value="filters.silentRecordOnly"
          clearable
          :options="silentOptions"
          placeholder="是否静默记录"
        />
        <n-date-picker
          v-model:value="filters.date"
          type="datetimerange"
          clearable
          class="md:col-span-2"
          :actions="['confirm', 'clear']"
          start-placeholder="检测开始时间"
          end-placeholder="检测结束时间"
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="text-sm text-[var(--hcw-text-secondary)]">
          {{ mode === 'alert' ? '待处理通道门未取用：' : '通道门未取用记录：' }}
          <span class="text-base font-semibold text-orange-400 mx-1">{{ pagination.totalItems }}</span>
          条
          <span v-if="checkedKeys.length > 0" class="ml-3">已选 {{ checkedKeys.length }} 条</span>
        </div>
        <div class="flex items-center gap-2">
          <n-button type="primary" @click="onSearch">查询</n-button>
          <n-button @click="onReset">重置</n-button>
          <n-button type="warning" secondary :disabled="selectedPendingRows.length === 0" @click="openBatchHandle">
            批量处理（{{ selectedPendingRows.length }}）
          </n-button>
          <n-button type="primary" secondary :loading="exporting" @click="onExport">导出</n-button>
        </div>
      </div>
    </div>

    <div class="transparent-table">
      <n-data-table
        v-model:checked-row-keys="checkedKeys"
        :columns="columns"
        :data="tableData"
        :loading="loading"
        :row-key="row => row.id"
        :virtual-scroll="true"
        :max-height="'65vh'"
        :scroll-x="1650"
      />
    </div>

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />

    <GateHandleDialog v-model:visible="handleVisible" :rows="handleRows" @done="onHandled" />
  </div>
</template>

<script setup lang="tsx">
import { computed, h, onMounted, reactive, ref } from 'vue';
import { NButton, NDataTable, NTag, type DataTableColumns } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import {
  GATE_HANDLING_LABEL_MAP,
  GATE_HANDLING_OPTIONS,
  exportGateUnclaimedCsv,
  fetchGateUnclaimedRecords,
  type GateHandleStatus,
  type GateHandlingMethod,
  type GateUnclaimedQueryParams,
  type GateUnclaimedRecord
} from '@/service/api/gate-unclaimed';
import GateHandleDialog from '@/views/alert/overtake/component/gate-handle-dialog.vue';

const props = defineProps<{
  mode: 'alert' | 'record';
}>();

const emit = defineEmits<{
  (e: 'total-change', total: number): void;
}>();

const statusOptions: { label: string; value: GateHandleStatus }[] = [
  { label: '待处理', value: 'pending' },
  { label: '已处理', value: 'handled' }
];

const silentOptions = [
  { label: '静默记录', value: 'true' },
  { label: '声光报警', value: 'false' }
];

const filters = reactive<{
  rfid: string;
  consumable: string;
  deviceId: string;
  batchId: number | null;
  handleStatus: GateHandleStatus | null;
  handlingMethod: GateHandlingMethod | null;
  silentRecordOnly: string | null;
  date: [number, number] | null;
}>({
  rfid: '',
  consumable: '',
  deviceId: '',
  batchId: null,
  handleStatus: null,
  handlingMethod: null,
  silentRecordOnly: null,
  date: null
});

const pagination = reactive({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const tableData = ref<GateUnclaimedRecord[]>([]);
const checkedKeys = ref<number[]>([]);
const loading = ref(false);
const exporting = ref(false);
const handleVisible = ref(false);
const handleRows = ref<GateUnclaimedRecord[]>([]);

const selectedPendingRows = computed(() => {
  const keySet = new Set(checkedKeys.value);
  return tableData.value.filter(row => keySet.has(row.id) && !row.handlingMethod);
});

const buildQuery = (page: number, pagesize: number): GateUnclaimedQueryParams => {
  const q: GateUnclaimedQueryParams = { page, pagesize };
  if (props.mode === 'alert') {
    q.handleStatus = 'pending';
  } else if (filters.handleStatus) {
    q.handleStatus = filters.handleStatus;
  }
  if (filters.handlingMethod) q.handlingMethod = filters.handlingMethod;
  if (filters.rfid.trim()) q.rfid = filters.rfid.trim();
  if (filters.consumable.trim()) q.consumable = filters.consumable.trim();
  if (filters.deviceId.trim()) q.deviceId = filters.deviceId.trim();
  if (filters.batchId !== null) q.batchId = filters.batchId;
  if (filters.silentRecordOnly === 'true') q.silentRecordOnly = true;
  if (filters.silentRecordOnly === 'false') q.silentRecordOnly = false;
  if (filters.date) {
    q.date = [
      dayjs(filters.date[0]).format('YYYY-MM-DD HH:mm:ss'),
      dayjs(filters.date[1]).format('YYYY-MM-DD HH:mm:ss')
    ];
  }
  return q;
};

const load = async () => {
  loading.value = true;
  try {
    const res = await fetchGateUnclaimedRecords(buildQuery(pagination.currentPage, pagination.pageSize));
    tableData.value = res.items;
    pagination.totalItems = res.total;
    checkedKeys.value = [];
    emit('total-change', res.total);
  } catch (err) {
    tableData.value = [];
    pagination.totalItems = 0;
    window.$message?.error(err instanceof Error ? err.message : '获取通道门未取用记录失败');
  } finally {
    loading.value = false;
  }
};

const onSearch = () => {
  pagination.currentPage = 1;
  load();
};

const onReset = () => {
  filters.rfid = '';
  filters.consumable = '';
  filters.deviceId = '';
  filters.batchId = null;
  filters.handleStatus = null;
  filters.handlingMethod = null;
  filters.silentRecordOnly = null;
  filters.date = null;
  pagination.currentPage = 1;
  load();
};

const handlePageChange = (newPage: number) => {
  pagination.currentPage = newPage;
  load();
};

const openSingleHandle = (row: GateUnclaimedRecord) => {
  handleRows.value = [row];
  handleVisible.value = true;
};

const openBatchHandle = () => {
  if (selectedPendingRows.value.length === 0) return;
  handleRows.value = selectedPendingRows.value;
  handleVisible.value = true;
};

const onHandled = () => {
  load();
};

const onExport = async () => {
  exporting.value = true;
  try {
    const res = await fetchGateUnclaimedRecords(buildQuery(1, 50000));
    if (res.items.length === 0) {
      window.$message?.warning('当前筛选条件下没有可导出的数据');
      return;
    }
    exportGateUnclaimedCsv(res.items);
  } catch (err) {
    window.$message?.error(err instanceof Error ? err.message : '导出失败');
  } finally {
    exporting.value = false;
  }
};

const columns = computed<DataTableColumns<GateUnclaimedRecord>>(() => [
  {
    type: 'selection',
    disabled: row => Boolean(row.handlingMethod)
  },
  { title: () => createTableHeader('检测时间'), key: 'detectedAt', width: 165 },
  { title: () => createTableHeader('通道门'), key: 'deviceId', width: 130 },
  { title: () => createTableHeader('批次ID'), key: 'batchId', width: 85 },
  { title: () => createTableHeader('唯一码'), key: 'rfid', width: 185 },
  { title: () => createTableHeader('耗材子编码'), key: 'code', width: 120 },
  { title: () => createTableHeader('耗材名称'), key: 'name', width: 200, ellipsis: { tooltip: true } },
  { title: () => createTableHeader('规格型号'), key: 'spec', width: 120 },
  { title: () => createTableHeader('批号'), key: 'batch', width: 100 },
  { title: () => createTableHeader('单位'), key: 'unit', width: 64 },
  {
    title: () => createTableHeader('模式'),
    key: 'silentRecordOnly',
    width: 82,
    render: row =>
      h(NTag, { size: 'small', type: row.silentRecordOnly ? 'default' : 'warning' }, () =>
        row.silentRecordOnly ? '静默' : '报警'
      )
  },
  {
    title: () => createTableHeader('处理状态'),
    key: 'handlingMethod',
    width: 110,
    render: row =>
      row.handlingMethod
        ? h(NTag, { size: 'small', type: 'success' }, () => GATE_HANDLING_LABEL_MAP[row.handlingMethod!])
        : h(NTag, { size: 'small', type: 'error' }, () => '待处理')
  },
  {
    title: () => createTableHeader('处理人'),
    key: 'handlerName',
    width: 90,
    render: row => row.handlerName || '-'
  },
  {
    title: () => createTableHeader('处理时间'),
    key: 'handledAt',
    width: 160,
    render: row => row.handledAt || '-'
  },
  {
    title: () => createTableHeader('备注'),
    key: 'handleRemark',
    width: 140,
    ellipsis: { tooltip: true },
    render: row => row.handleRemark || '-'
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    width: 84,
    fixed: 'right',
    render: row =>
      row.handlingMethod
        ? h('span', { class: 'text-xs text-gray-400' }, '已处理')
        : h(
            NButton,
            {
              type: 'primary',
              size: 'small',
              onClick: () => openSingleHandle(row)
            },
            () => '处理'
          )
  }
]);

defineExpose({ reload: load });

onMounted(() => {
  load();
});
</script>
