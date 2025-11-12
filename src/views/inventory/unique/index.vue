<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 修改为网格布局 -->
        <div class="grid grid-cols-5 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 6rem">耗材子编码</label>
            <n-input v-model:value="searchParams.code" placeholder="请输入耗材子编码" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">耗材名称</label>
            <n-input v-model:value="searchParams.name" placeholder="请输入耗材名称" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">唯一码</label>
            <n-input v-model:value="searchParams.rfid" placeholder="请输入唯一码" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 7.5rem">失效日期范围</label>
            <n-select
              v-model:value="searchParams.expiryDateRange"
              :options="dateRangeOptions"
              placeholder="请选择日期范围"
              style="width: 180px"
              @update:value="handleDateRangeChange"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">规格型号</label>
            <n-input v-model:value="searchParams.spec" placeholder="请输入规格型号" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 6rem">生产厂家</label>
            <n-input v-model:value="searchParams.manufacturer" placeholder="请输入生产厂家" style="width: 180px" />
          </div>

          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">批号</label>
            <n-input v-model:value="searchParams.batch" placeholder="请输入批号" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">品牌</label>
            <n-input v-model:value="searchParams.brand" placeholder="请输入品牌" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 7.5rem">耗材状态</label>
            <n-select
              v-model:value="searchParams.type"
              :options="statusOptions"
              placeholder="请选择耗材状态"
              style="width: 180px"
              @update:value="handleStatusChange"
            />
          </div>
        </div>
        <!-- 地点与库存状态筛选行（与按批号展示保持一致） -->
        <div class="grid grid-cols-5 gap-6 mt-4">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">存放地点</label>
            <n-select
              v-model:value="searchParams.locationIdList"
              multiple
              :options="locationFilterOptions"
              placeholder="请选择地点（默认全部）"
              style="width: 240px"
              @update:value="handleLocationSelectChange"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">库存状态</label>
            <n-select
              v-model:value="searchParams.statusList"
              multiple
              :options="statusFilterOptions"
              placeholder="请选择库存状态"
              style="width: 240px"
              @update:value="handleStatusSelectChange"
            />
          </div>
        </div>
        <div class="flex justify-end mt-18">
          <n-button type="primary" @click="search">查询</n-button>
          <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
        </div>
      </n-form>
    </div>
    <!-- 表格区域 -->
    <n-data-table
      :columns="columns"
      :data="inventoryList"
      :row-key="row => row.id"
      :virtual-scroll="true"
      :max-height="'70vh'"
      @update:sorter="handleSorter"
    />
  </div>
  <TablePaginate
    :total="pagination.totalItems"
    :page-size="pagination.pageSize"
    :current-page="pagination.currentPage"
    @page-change="handlePageChange"
  />
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import dayjs from 'dayjs';
import type { SortOrder } from 'naive-ui/es/data-table/src/interface';
import { createTableHeader } from '@/composables/table-header';
import { paginateSize } from '@/settings/table-paginate';
// 引入 fetchInventoryList 方法
import { fetchInventoryList } from '@/service/api/inventory';
import { request } from '@/service/request';

// 耗材状态选项
const statusOptions = [
  { label: '正常', value: 'normal' },
  { label: '效期预警', value: 'nearExpiry' },
  { label: 'spd系统已停用', value: 'stop' }
];
// 库存状态筛选（表单）
const statusFilterOptions = [
  { label: '全部', value: 'ALL' },
  { label: '在库', value: 'inStock' },
  { label: '取用', value: 'taken' },
  { label: '已消耗', value: 'consumed' },
  { label: '消耗退回', value: 'usedReturn' }
];
// 地点筛选项
const locationFilterOptions = ref<{ label: string; value: number | string }[]>([{ label: '全部', value: 'ALL' }]);

// 日期范围选项
const dateRangeOptions = [
  { label: '30天', value: 30 },
  { label: '60天', value: 60 },
  { label: '90天', value: 90 },
  { label: '180天', value: 180 }
];

// 处理日期范围选择
// 为参数 value 指定明确的类型，避免隐式 any 类型
const handleDateRangeChange = (value: string | null) => {
  if (value !== 'custom') {
    const endDate = dayjs();
    const startDate = value ? endDate.subtract(parseInt(value), 'day') : endDate;
    // 这里可以将转换后的日期范围传递给后端
    console.log('选择的日期范围：', startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));
  }
};

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

// 搜索参数
const searchParams = ref({
  code: '',
  name: '',
  spec: '',
  manufacturer: '',
  batch: '',
  brand: '',
  rfid: '',
  type: null,
  expiryDateRange: null,
  page: pagination.value.currentPage,
  pagesize: pagination.value.pageSize,
  searchType: 'rfid',
  orderbyName: ['code'],
  orderbyDirection: [0],
  statusList: ['inStock'],
  locationIdList: [] as number[]
});
const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  searchParams.value.page = newPage; // 添加这行同步参数
  searchParams.value.pagesize = pagination.value.pageSize; // 保持pagesize同步
  search();
};
// 修改表格列配置声明方式（移除函数包裹）
const columns: DataTableColumns<InventoryManagement.InventoryTableColumn> = [
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    render: (_, index) => index + 1
  },
  { title: () => createTableHeader('存放地点'), key: 'locationName', render: row => row.locationName || '-' },
  {
    title: () => createTableHeader('耗材子编码'),
    key: 'code',
    sorter: {
      multiple: 1 // 设置排序优先级为最高
    },
    sortOrder: () => getSortOrder('code')
  },
  {
    title: () => createTableHeader('库存状态'),
    key: 'status',
    render(row) {
      const map: Record<string, string> = {
        inStock: 'background:#18a058;color:#fff',
        taken: 'background:#2080f0;color:#fff',
        consumed: 'background:#909399;color:#fff',
        usedReturn: 'background:#f0a020;color:#fff'
      };
      const labelMap: Record<string, string> = {
        inStock: '在库',
        taken: '取用',
        consumed: '已消耗',
        usedReturn: '消耗退回'
      };
      return h('span', { style: `display:inline-block;padding:2px 6px;border-radius:4px;${map[row.status] || ''}` }, labelMap[row.status] || row.status);
    }
  },
  {
    title: () => createTableHeader('耗材名称'),
    key: 'name'
  },
  {
    title: () => createTableHeader('规格型号'),
    key: 'spec'
  },
  {
    title: () => createTableHeader('生产厂家'),
    key: 'manufacturer'
  },
  {
    title: () => createTableHeader('品牌'),
    key: 'brand'
  },
  {
    title: () => createTableHeader('批号'),
    key: 'batch',
    sorter: {
      multiple: 2 // 设置排序优先级次之
    },
    sortOrder: () => getSortOrder('batch')
  },
  {
    title: () => createTableHeader('唯一码'),
    key: 'rfid',
    sorter: {
      multiple: 3 // 设置排序优先级次之
    },
    sortOrder: () => getSortOrder('rfid')
  },
  {
    title: () => createTableHeader('生产日期'),
    key: 'productionDate'
  },
  {
    title: () => createTableHeader('失效日期'),
    key: 'expiryDate'
  },
  {
    title: () => createTableHeader('耗材状态'),
    key: 'type',

    render: (row: any) => {
      let style = 'display: inline-block; padding: 4px 8px; color: white;';
      switch (row.type) {
        case 'spd系统停用':
          style += 'background-color: red;';
          break;
        case '效期预警':
          style += 'background-color: #FFCC00;';
          break;
        case '正常':
          style += 'background-color: green;';
          break;
      }
      return h('div', { style }, row.type);
    }
  }
];

// 修改搜索方法，调用 fetchInventoryList API
const search = async () => {
  try {
    const result = await fetchInventoryList(searchParams.value);
    pagination.value.totalItems = result.data!.total;

    inventoryList.value = result.data!.items;
  } catch (error) {
    console.error('获取库存列表失败:', error);
  }
};

function getSortOrder(columnKey: string): SortOrder {
  const index = searchParams.value.orderbyName.indexOf(columnKey);

  return index !== -1 ? (searchParams.value.orderbyDirection[index] === 0 ? 'ascend' : 'descend') : false;
}

const handleSorter = (sorter: { columnKey: string; order: 'ascend' | 'descend' | false }[]) => {
  const newOrderbyName: string[] = [];
  const newOrderbyDirection: number[] = [];

  sorter.forEach(sort => {
    if (sort.order) {
      newOrderbyName.push(sort.columnKey);
      newOrderbyDirection.push(sort.order === 'ascend' ? 0 : 1);
    }
  });

  searchParams.value.orderbyName = newOrderbyName;
  searchParams.value.orderbyDirection = newOrderbyDirection;
  search();
};

// 处理耗材状态选择变化
const handleStatusChange = (value: any) => {
  console.log('选择的耗材状态：', value);
};
// 重置方法
const resetSearch = () => {
  searchParams.value = {
    code: '',
    name: '',
    spec: '',
    manufacturer: '',
    batch: '',
    brand: '',
    rfid: '',
    expiryDateRange: null,
    type: null,
    page: 1, // 重置时应回到第一页
    pagesize: pagination.value.pageSize,
    searchType: 'rfid',
    orderbyName: ['code'],
    orderbyDirection: [0],
    statusList: ['inStock'],
    // 默认全部地点，避免空数组导致接口查询不到
    locationIdList: locationFilterOptions.value
      .filter(o => o.value !== 'ALL')
      .map(o => o.value as number)
  };
  // 同时重置分页器的当前页
  pagination.value.currentPage = 1;
  search();
};
// 库存列表
const inventoryList = ref<InventoryManagement.InventoryTableColumn[]>([]);
const handleStatusSelectChange = (vals: any[]) => {
  const ALL = ['inStock','taken','consumed','usedReturn'];
  const v = Array.isArray(vals) ? vals.slice() : [];
  if (v.includes('ALL')) searchParams.value.statusList = ALL;
  else if (v.length === 0) searchParams.value.statusList = ['inStock'];
  else searchParams.value.statusList = v as any;
  search();
};

const handleLocationSelectChange = (vals: Array<number|string>) => {
  const allIds = locationFilterOptions.value.filter(o => o.value !== 'ALL').map(o => o.value as number);
  if (Array.isArray(vals) && vals.includes('ALL')) searchParams.value.locationIdList = allIds as any;
  else if (!vals || vals.length === 0) searchParams.value.locationIdList = allIds as any;
  else searchParams.value.locationIdList = vals.filter(v => v !== 'ALL');
  search();
};

onMounted(() => {
  request.get<any>('/api/locations/list').then(res => {
    const items = (res.data?.items || []) as Array<{ id: number; name: string }>;
    locationFilterOptions.value = [{ label: '全部', value: 'ALL' }].concat(items.map(i => ({ label: i.name, value: i.id })));
    searchParams.value.locationIdList = items.map(i => i.id);
  }).finally(() => {
    search();
  });
});
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
