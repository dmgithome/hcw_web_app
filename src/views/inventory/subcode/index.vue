<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 修改为网格布局 -->
        <div class="grid grid-cols-5 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 6rem">耗材子编码</label>
            <n-input
              ref="firstInputRef"
              v-model:value="searchParams.code"
              placeholder="请输入耗材子编码"
              style="width: 180px"
              @focus="handleFirstInputFocus"
              @blur="handleFirstInputBlur"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">耗材名称</label>
            <n-input v-model:value="searchParams.name" placeholder="请输入耗材名称" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 8rem">失效日期范围</label>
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
            <label class="mr-2" style="width: 5rem">生产厂家</label>
            <n-input v-model:value="searchParams.manufacturer" placeholder="请输入生产厂家" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 6rem">品牌</label>
            <n-input v-model:value="searchParams.brand" placeholder="请输入品牌" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">耗材状态</label>
            <n-select
              v-model:value="searchParams.type"
              :options="typeOptions"
              placeholder="请选择耗材状态"
              style="width: 180px"
              @update:value="handletypeChange"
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
    <n-data-table :columns="columns" :data="inventoryList" :virtual-scroll="true" :max-height="'70vh'" @update:sorter="handleSorterChange" />
  </div>
  <TablePaginate
    :total="pagination.totalItems"
    :page-size="pagination.pageSize"
    :current-page="pagination.currentPage"
    @page-change="handlePageChange"
  />
</template>

<script setup lang="tsx">
import { ref, h, onMounted, nextTick } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import dayjs from 'dayjs';
import { SortOrder } from 'naive-ui/es/data-table/src/interface';
import { createTableHeader } from '@/composables/table-header';
import { paginateSize } from '@/settings/table-paginate';
import { fetchInventoryList } from '@/service/api/inventory';

// 第一个输入框的引用
const firstInputRef = ref();
// 标记是否是首次自动聚焦
const isFirstAutoFocus = ref(true);
// 标记是否正在处理自动聚焦
const isHandlingAutoFocus = ref(false);

// 耗材状态选项
const typeOptions = [
  { label: '正常', value: 'normal' },
  { label: '效期预警', value: 'nearExpiry' },
  { label: 'spd系统已停用', value: 'stop' }
];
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
  brand: '',
  type: null,
  expiryDateRange: null,
  page: pagination.value.currentPage,
  pagesize: pagination.value.pageSize,
  searchType: 'code',
  orderbyName: ['code'],
  orderbyDirection: [0]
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
  {
    title: () => createTableHeader('货柜名称'),
    key: 'cabinet.name',
    render: row => row.cabinet?.name || '-'
  },
  {
    title: () => createTableHeader('耗材子编码'),
    key: 'code',
    sortOrder: () => {
      const index = searchParams.value.orderbyName.indexOf('code');
      return index > -1 ? (searchParams.value.orderbyDirection[index] === 0 ? 'ascend' : 'descend') : false;
    },
    sorter: true,
    render(row) {
      return <span>{row.code}</span>;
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
  console.log('排序字段：', columnKey, '排序方向：', order);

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

// 处理耗材状态选择变化
const handletypeChange = (value: any) => {
  console.log('选择的耗材状态：', value);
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
    orderbyDirection: [0]
  };
  // 同时重置分页器的当前页
  pagination.value.currentPage = 1;
  search();
};
// 库存列表
const inventoryList = ref<InventoryManagement.InventoryTableColumn[]>([]);

// 处理第一个输入框聚焦事件 - 防止安卓系统自动弹出软键盘
const handleFirstInputFocus = () => {
  // 如果是首次自动聚焦，则阻止软键盘弹出
  if (isFirstAutoFocus.value && !isHandlingAutoFocus.value) {
    isHandlingAutoFocus.value = true;
    // 立即失去焦点，防止软键盘弹出
    nextTick(() => {
      if (firstInputRef.value && firstInputRef.value.blur) {
        firstInputRef.value.blur();
      }
      isFirstAutoFocus.value = false;
      isHandlingAutoFocus.value = false;
    });
  }
};

// 处理第一个输入框失去焦点事件
const handleFirstInputBlur = () => {
  // 重置处理状态
  if (isHandlingAutoFocus.value) {
    isHandlingAutoFocus.value = false;
  }
};

// 在组件挂载时调用 search 方法
onMounted(() => {
  search();
});
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
