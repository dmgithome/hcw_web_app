<template>
  <div>
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFieldsV2"
      :date-config="{
        type: 'datetimerange',
        shortcuts: true,
        shortcutsList: rangeShortcuts,
        actions: ['confirm'],
        disabledDate: disableFutureDateTime
      }"
      class="transparent-card"
      @search="search"
      @reset="resetSearch"
    />

    <!-- 表格区域：按 created_at 倒序 -->
    <div class="mt-4 transparent-table">
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
    </div>

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
  </div>
</template>

<script setup lang="tsx">
import { ref, onMounted } from 'vue';
import { NDataTable } from 'naive-ui';
import dayjs from 'dayjs';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import { fetchStockMovementList, type StockMovementLedgerRequest } from '@/service/api/record';
import { request } from '@/service/request';
import { fetchUserSelectData } from '@/service/api/system';

type DateRange = [number, number] | null;

interface SearchParams {
  rfid?: string;
  date: DateRange;
  statusList: string[];
}

const ALL_STATUS_LIST = ['inStock', 'taken', 'consumed', 'usedReturn'];

const searchParams = ref<SearchParams>({ rfid: '', date: null, statusList: ALL_STATUS_LIST.slice() });

const statusFilterOptions = [
  { label: '全部', value: 'ALL' },
  { label: '在库', value: 'inStock' },
  { label: '取用', value: 'taken' },
  { label: '已消耗', value: 'consumed' },
  { label: '消耗退回', value: 'usedReturn' }
];

const headerFieldsV2 = [
  { label: '唯一码', prop: 'rfid', type: 'input', lg: 3 },
  { label: '时间范围', prop: 'date', type: 'datetimerange', lg: 6 },
  {
    label: '库存状态',
    prop: 'statusList',
    type: 'select',
    options: statusFilterOptions as any,
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3,
    onUpdateValue: (vals: any[]) => handleStatusSelectChange(vals)
  }
];

const pagination = ref({ totalItems: 0, pageSize: paginateSize, currentPage: 1 });

const disableFutureDateTime = (ts: number) => ts > Date.now();
// 为 datetimerange 提供可用的快捷选项，替代不支持的 now 动作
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

const opTypeMap: Record<string, string> = {
  Inbound: '入库',
  Take: '取用',
  ReturnUnused: '归还',
  Consume: '消耗',
  ReturnUsed: '消耗退回',
  ReturnSupplier: '退库'
};
const statusMap: Record<string, string> = {
  inStock: '在库',
  taken: '已取用',
  consumed: '已消耗',
  usedReturn: '消耗退回'
};

const columns = ref([
  { title: () => createTableHeader('序号'), key: 'index', render: (_: any, i: number) => i + 1 },
  { title: () => createTableHeader('RFID'), key: 'rfid' },
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('品牌'), key: 'brand' },
  { title: () => createTableHeader('单位'), key: 'unit' },
  { title: () => createTableHeader('批号'), key: 'batch' },
  {
    title: () => createTableHeader('操作类型'),
    key: 'operation_type',
    render: (row: any) => opTypeMap[row.operation_type] || row.operation_type
  },
  {
    title: () => createTableHeader('原状态'),
    key: 'status_from',
    render: (row: any) => statusMap[row.status_from] || row.status_from || '-'
  },
  {
    title: () => createTableHeader('新状态'),
    key: 'status_to',
    render: (row: any) => statusMap[row.status_to] || row.status_to || '-'
  },
  {
    title: () => createTableHeader('来源位置'),
    key: 'location_from_id',
    render: (row: any) => locationName(String(row.location_from_id))
  },
  {
    title: () => createTableHeader('目标位置'),
    key: 'location_to_id',
    render: (row: any) => locationName(String(row.location_to_id))
  },
  {
    title: () => createTableHeader('操作人'),
    key: 'operator_id',
    render: (row: any) => userName(String(row.operator_id))
  },
  { title: () => createTableHeader('操作时间'), key: 'created_at' },
  { title: () => createTableHeader('更新时间'), key: 'updated_at' }
]);

const tableData = ref<any[]>([]);

// 映射缓存（页面级）
const locMap = ref<Record<string, string>>({});
const usrMap = ref<Record<string, string>>({});
const locationName = (id?: string) => (id && locMap.value[id]) || (id ? `#${id}` : '-');
const userName = (id?: string) => (id && usrMap.value[id]) || (id ? `#${id}` : '-');

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search();
};

const search = async () => {
  const payload: StockMovementLedgerRequest = {
    page: pagination.value.currentPage,
    pagesize: pagination.value.pageSize
  };

  if (searchParams.value.rfid && searchParams.value.rfid.trim()) {
    payload.rfid = searchParams.value.rfid.trim();
  }

  if (Array.isArray(searchParams.value.statusList) && searchParams.value.statusList.length > 0) {
    payload.statusList = searchParams.value.statusList;
  }

  if (searchParams.value.date) {
    const [start, end] = searchParams.value.date;
    payload.startTime = dayjs(start).format('YYYY-MM-DD HH:mm:ss');
    payload.endTime = dayjs(end).format('YYYY-MM-DD HH:mm:ss');
  }

  try {
    const res = await fetchStockMovementList(payload);
    if ((res as any)?.error) {
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }
    tableData.value = (res as any).data.items || [];
    pagination.value.totalItems = (res as any).data.total || 0;
  } catch (e) {
    console.error('获取出入台账失败:', e);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

const resetSearch = () => {
  searchParams.value = { rfid: '', date: null, statusList: ALL_STATUS_LIST.slice() };
  pagination.value.currentPage = 1;
  tableData.value = [];
  pagination.value.totalItems = 0;
};

const handleStatusSelectChange = (vals: any[]) => {
  const v = Array.isArray(vals) ? vals.slice() : [];
  if (v.includes('ALL')) {
    searchParams.value.statusList = ALL_STATUS_LIST.slice();
  } else if (v.length === 0) {
    // 出入台账默认“全部”，清空时还原为全部
    searchParams.value.statusList = ALL_STATUS_LIST.slice();
  } else {
    searchParams.value.statusList = v as any;
  }
};

// 页面挂载时加载字典
onMounted(async () => {
  try {
    const [locRes, usrRes] = await Promise.all([
      request.get<{ items: { id: string | number; name: string }[] }>('/api/locations/list'),
      fetchUserSelectData()
    ]);
    const litems = (locRes?.data?.items || []) as { id: string | number; name: string }[];
    locMap.value = litems.reduce(
      (acc, it) => {
        acc[String(it.id)] = it.name;
        return acc;
      },
      {} as Record<string, string>
    );

    const uitems = ((usrRes as any)?.data || []) as { label: string; value: number }[];
    usrMap.value = uitems.reduce(
      (acc, it) => {
        acc[String(it.value)] = it.label;
        return acc;
      },
      {} as Record<string, string>
    );
  } catch (e) {
    console.warn('字典加载失败（位置/用户）：', e);
  }
});
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
.n-descriptions {
  --n-label-width: 6rem;
}
</style>
