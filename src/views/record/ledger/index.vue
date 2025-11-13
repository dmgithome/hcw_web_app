<template>
  <div>
    <!-- 查询区：RFID + 时间范围(可空，默认7天) + 库存状态 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="80" label-placement="left" inline>
        <div class="grid grid-cols-5 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 4rem">唯一码</label>
            <n-input v-model:value="searchParams.rfid" placeholder="请输入RFID" style="width: 220px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">时间范围</label>
            <n-date-picker
              v-model:value="searchParams.date"
              type="datetimerange"
              :disabled-date="disableFutureDateTime"
              :actions="['confirm']"
              :shortcuts="rangeShortcuts"
              placeholder="不选默认近7天"
              style="width: 360px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">库存状态</label>
            <n-select
              v-model:value="searchParams.status"
              :options="statusOptions"
              clearable
              placeholder="不选则不限"
              style="width: 220px"
            />
          </div>
        </div>
        <div class="flex justify-end mt-18">
          <n-button type="primary" @click="search">查询</n-button>
          <n-button type="primary" class="ml-2" @click="resetSearch">重置</n-button>
        </div>
      </n-form>
    </div>

    <!-- 耗材信息（与唯一码追溯一致） -->
    <n-descriptions :column="4" label-placement="top" style="font-size: 18px">
      <n-descriptions-item label="耗材子编码">{{ consumableInfo.code }}</n-descriptions-item>
      <n-descriptions-item label="耗材名称">{{ consumableInfo.name }}</n-descriptions-item>
      <n-descriptions-item label="规格型号">{{ consumableInfo.spec }}</n-descriptions-item>
      <n-descriptions-item label="生产厂家">{{ consumableInfo.manufacturer }}</n-descriptions-item>
      <n-descriptions-item label="品牌">{{ consumableInfo.brand }}</n-descriptions-item>
      <n-descriptions-item label="单位">{{ consumableInfo.unit }}</n-descriptions-item>
      <n-descriptions-item label="唯一码">{{ consumableInfo.rfid }}</n-descriptions-item>
      <n-descriptions-item label="批号">{{ consumableInfo.batch }}</n-descriptions-item>
    </n-descriptions>

    <!-- 表格区域：按 created_at 倒序 -->
    <div class="mt-4">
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
import dayjs from 'dayjs';
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker, NDescriptions, NDescriptionsItem } from 'naive-ui';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import { fetchStockMovementList, type StockMovementLedgerRequest, fetchSearchByrfidList } from '@/service/api/record';
import { request } from '@/service/request';
import { fetchUserSelectData } from '@/service/api/system';

type DateRange = [number, number] | null;

interface SearchParams {
  rfid: string;
  date: DateRange;
  status: string | null;
}

const searchParams = ref<SearchParams>({ rfid: '', date: null, status: null });

const statusOptions = [
  { label: '在库', value: 'inStock' },
  { label: '已取用', value: 'taken' },
  { label: '已消耗', value: 'consumed' },
  { label: '消耗退回', value: 'returned' }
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
  returned: '消耗退回'
};

const columns = ref([
  { title: () => createTableHeader('序号'), key: 'index', render: (_: any, i: number) => i + 1 },
  { title: () => createTableHeader('RFID'), key: 'rfid' },
  { title: () => createTableHeader('操作类型'), key: 'operation_type', render: (row: any) => opTypeMap[row.operation_type] || row.operation_type },
  { title: () => createTableHeader('原状态'), key: 'status_from', render: (row: any) => statusMap[row.status_from] || row.status_from || '-' },
  { title: () => createTableHeader('新状态'), key: 'status_to', render: (row: any) => statusMap[row.status_to] || row.status_to || '-' },
  { title: () => createTableHeader('来源位置'), key: 'location_from_id', render: (row: any) => locationName(String(row.location_from_id)) },
  { title: () => createTableHeader('目标位置'), key: 'location_to_id', render: (row: any) => locationName(String(row.location_to_id)) },
  { title: () => createTableHeader('操作人'), key: 'operator_id', render: (row: any) => userName(String(row.operator_id)) },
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
  // 必填：RFID
  if (!searchParams.value.rfid) {
    tableData.value = [];
    pagination.value.totalItems = 0;
    // 清空头部信息
    resetHeader();
    return;
  }

  // 头部耗材信息（独立于列表）
  try {
    const headerRes = await fetchSearchByrfidList({ rfid: searchParams.value.rfid.trim() });
    if (!(headerRes as any)?.error) {
      const d = (headerRes as any).data || {};
      consumableInfo.value.code = d.code || '';
      consumableInfo.value.name = d.name || '';
      consumableInfo.value.spec = d.spec || '';
      consumableInfo.value.manufacturer = d.manufacturer || '';
      consumableInfo.value.brand = d.brand || '';
      consumableInfo.value.unit = d.unit || '';
      consumableInfo.value.rfid = d.rfid || '';
      consumableInfo.value.batch = d.batch || '';
    } else {
      resetHeader();
    }
  } catch { resetHeader(); }

  const payload: StockMovementLedgerRequest = {
    rfid: searchParams.value.rfid.trim(),
    status: searchParams.value.status || undefined,
    page: pagination.value.currentPage,
    pagesize: pagination.value.pageSize
  };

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
  searchParams.value = { rfid: '', date: null, status: null };
  pagination.value.currentPage = 1;
  tableData.value = [];
  pagination.value.totalItems = 0;
  resetHeader();
};

// 头部信息容器
const consumableInfo = ref<{ code: string; name: string; spec: string; manufacturer: string; brand: string; unit: string; rfid: string; batch: string }>(
  { code: '', name: '', spec: '', manufacturer: '', brand: '', unit: '', rfid: '', batch: '' }
);
const resetHeader = () => {
  Object.keys(consumableInfo.value).forEach(k => ((consumableInfo.value as any)[k] = ''));
};

// 页面挂载时加载字典
onMounted(async () => {
  try {
    const [locRes, usrRes] = await Promise.all([
      request.get<{ items: { id: string | number; name: string }[] }>('/api/locations/list'),
      fetchUserSelectData()
    ]);
    const litems = (locRes?.data?.items || []) as { id: string | number; name: string }[];
    locMap.value = litems.reduce((acc, it) => {
      acc[String(it.id)] = it.name;
      return acc;
    }, {} as Record<string, string>);

    const uitems = ((usrRes as any)?.data || []) as { label: string; value: number }[];
    usrMap.value = uitems.reduce((acc, it) => {
      acc[String(it.value)] = it.label;
      return acc;
    }, {} as Record<string, string>);
  } catch (e) {
    console.warn('字典加载失败（位置/用户）：', e);
  }
});
</script>

<style scoped>
.query-area { margin-bottom: 20px; }
.n-descriptions { --n-label-width: 6rem; }
</style>
