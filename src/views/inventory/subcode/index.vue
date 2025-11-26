<template>
  <div>
    <!-- 搜索框区域 -->
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFieldsV2"
      class="transparent-card"
      use-grid-actions
      :grid-action-span="9"
      :grid-action-lg="9"
      :grid-action-md="12"
      :grid-action-sm="6"
      @search="search"
      @reset="resetSearch"
    >
      <template #extra-actions>
        <n-button size="medium" type="primary" secondary @click="onExport">
          导出
        </n-button>
      </template>
    </record-query-header-v2>
    <!-- 表格区域 -->
    <div class="mt-4 transparent-table">
      <n-data-table
        :columns="columns"
        :data="inventoryList"
        :virtual-scroll="true"
        :max-height="'70vh'"
        @update:sorter="handleSorterChange"
      />
    </div>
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
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import { createTableHeader } from '@/composables/table-header';
import { paginateSize } from '@/settings/table-paginate';
import { fetchInventoryList, exportInventoryListExcel } from '@/service/api/inventory';
import { request } from '@/service/request';

// 耗材状态选项
const typeOptions = [
  { label: '正常', value: 'normal' },
  { label: '效期预警', value: 'nearExpiry' },
  { label: 'spd系统已停用', value: 'stop' }
];
// 库存状态筛选（表单多选）
const statusSelectOptions = [
  { label: '全部', value: 'ALL' },
  { label: '在库', value: 'inStock' },
  { label: '取用', value: 'taken' },
  { label: '已消耗', value: 'consumed' },
  { label: '消耗退回', value: 'usedReturn' }
];
// 存放地点筛选项（表单多选）
const locationFilterOptions = ref<{ label: string; value: number | string }[]>([{ label: '全部', value: 'ALL' }]);
// 日期范围选项
const dateRangeOptions = [
  { label: '30天', value: 30 },
  { label: '60天', value: 60 },
  { label: '90天', value: 90 },
  { label: '180天', value: 180 }
];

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
  brand: '',
  type: null,
  expiryDateRange: null,
  page: pagination.value.currentPage,
  pagesize: pagination.value.pageSize,
  searchType: 'code',
  orderbyName: ['code'],
  orderbyDirection: [0],
  statusList: ['inStock'],
  locationIdList: [] as (number | string)[]
});

// 库存列表
const inventoryList = ref<InventoryManagement.InventoryTableColumn[]>([]);

const headerFieldsV2 = [
  { label: '耗材子编码', prop: 'code', type: 'input', lg: 3 },
  { label: '耗材名称', prop: 'name', type: 'input', lg: 3 },
  { label: '规格型号', prop: 'spec', type: 'input', lg: 3 },
  { label: '生产厂家', prop: 'manufacturer', type: 'input', lg: 3 },
  { label: '品牌', prop: 'brand', type: 'input', lg: 3 },
  { label: '耗材状态', prop: 'type', type: 'select', options: typeOptions as any, lg: 3 },
  { label: '失效日期范围', prop: 'expiryDateRange', type: 'select', options: dateRangeOptions as any, lg: 3 },
  {
    label: '存放地点',
    prop: 'locationIdList',
    type: 'select',
    options: locationFilterOptions.value as any,
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3,
    onUpdateValue: (vals: Array<number | string>) => handleLocationSelectChange(vals)
  },
  {
    label: '库存状态',
    prop: 'statusList',
    type: 'select',
    options: statusSelectOptions as any,
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3,
    onUpdateValue: (vals: any[]) => handleStatusSelectChange(vals)
  }
];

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
    sortOrder: () => {
      const index = searchParams.value.orderbyName.indexOf('code');
      if (index === -1) return false;
      return searchParams.value.orderbyDirection[index] === 0 ? 'ascend' : 'descend';
    },
    sorter: true,
    render(row) {
      return <span>{row.code}</span>;
    }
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
      return h(
        'span',
        { style: `display:inline-block;padding:2px 6px;border-radius:4px;${map[row.status] || ''}` },
        labelMap[row.status] || row.status
      );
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
    title: () => createTableHeader('数量'),
    key: 'number'
  },

  {
    title: () => createTableHeader('耗材状态'),
    key: 'type',
    render: (row: any) => {
      let style = 'display: inline-block; padding: 4px 8px; color: white;';
      // 修改为使用 row.type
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
        default:
          break;
      }
      return h('div', { style }, row.type);
    }
  }
];

// 修改搜索方法，调用 fetchInventoryList API
async function search() {
  const result = await fetchInventoryList(searchParams.value);
  pagination.value.totalItems = result.data!.total;
  inventoryList.value = result.data!.items;
}

// 导出当前筛选条件下的库存信息（子码模式，最多 5 万条）
async function onExport() {
  const payload = {
    ...searchParams.value,
    page: 1,
    pagesize: 50000
  };
  await exportInventoryListExcel(payload as any);
}

// 修改加载数据方法
const loadData = async () => {
  try {
    const { data } = await fetchInventoryList(searchParams.value);
    if (!data) {
      return;
    }
    inventoryList.value = data.items;
    pagination.value.totalItems = data.total;
  } catch (error) {
    // 错误处理
  }
};

const handleSorterChange = ({ columnKey, order }: { columnKey: string; order: 'ascend' | 'descend' | false }) => {
  if (order) {
    // 清空旧的排序参数
    searchParams.value.orderbyName = [];
    searchParams.value.orderbyDirection = [];

    searchParams.value.orderbyName.push(columnKey);
    searchParams.value.orderbyDirection.push(order === 'ascend' ? 0 : 1);
  } else {
    // 仅移除当前列的排序参数
    const index = searchParams.value.orderbyName.indexOf(columnKey);
    if (index > -1) {
      searchParams.value.orderbyName.splice(index, 1);
      searchParams.value.orderbyDirection.splice(index, 1);
    }
  }
  loadData();
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    code: '',
    name: '',
    spec: '',
    manufacturer: '',
    brand: '',
    searchType: 'code',
    type: null,
    expiryDateRange: null,
    page: 1,
    pagesize: pagination.value.pageSize,
    orderbyName: ['code'],
    orderbyDirection: [0],
    statusList: ['inStock'],
    locationIdList: locationFilterOptions.value.filter(o => o.value !== 'ALL').map(o => o.value as number)
  };
  // 同时重置分页器的当前页
  pagination.value.currentPage = 1;
  search();
};

// 在组件挂载时调用 search 方法
// 表单多选变更（库存状态/地点）
function handleStatusSelectChange(vals: any[]) {
  const ALL = ['inStock', 'taken', 'consumed', 'usedReturn'];
  const v = Array.isArray(vals) ? vals.slice() : [];
  if (v.includes('ALL')) {
    searchParams.value.statusList = ALL;
  } else if (v.length === 0) {
    // 至少要有一个，按约定默认在库
    searchParams.value.statusList = ['inStock'];
  } else {
    searchParams.value.statusList = v as any;
  }
  search();
}

function handleLocationSelectChange(vals: Array<number | string>) {
  const allIds = locationFilterOptions.value.filter(o => o.value !== 'ALL').map(o => o.value as number);
  if (Array.isArray(vals) && vals.includes('ALL')) {
    searchParams.value.locationIdList = allIds as any;
  } else if (!vals || vals.length === 0) {
    // 默认传全部
    searchParams.value.locationIdList = allIds as any;
  } else {
    searchParams.value.locationIdList = vals.filter(v => v !== 'ALL');
  }
  search();
}

onMounted(() => {
  // 预加载地点列表并设置默认“全部”
  request
    .get<any>('/api/locations/list')
    .then(res => {
      const items = (res.data?.items || []) as Array<{ id: number; name: string }>;
      locationFilterOptions.value = [{ label: '全部', value: 'ALL' }].concat(
        items.map(i => ({ label: i.name, value: i.id }))
      );
      // 默认传全部地点
      searchParams.value.locationIdList = items.map(i => i.id);
      // 同步更新查询头的地点选项
      headerFieldsV2[7].options = locationFilterOptions.value as any;
    })
    .finally(() => {
      search();
    });
});
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
