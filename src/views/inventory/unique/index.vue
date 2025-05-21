<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 修改为网格布局 -->
        <div class="grid grid-cols-6 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">耗材子编码</label>
            <n-input v-model="searchParams.code" placeholder="请输入耗材子编码" style="flex: 1;"/>
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">耗材名称</label>
            <n-input v-model="searchParams.name" placeholder="请输入耗材名称" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">唯一码</label>
            <n-input v-model="searchParams.rfid" placeholder="请输入唯一码" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">规格型号</label>
            <n-input v-model="searchParams.spec" placeholder="请输入规格型号" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">生产厂家</label>
            <n-input v-model="searchParams.manufacturer" placeholder="请输入生产厂家" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">批号</label>
            <n-input v-model="searchParams.batch" placeholder="请输入批号" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">品牌</label>
            <n-input v-model="searchParams.brand" placeholder="请输入品牌" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">状态</label>
            <n-select
              v-model="searchParams.status"
              :options="statusOptions"
              placeholder="请选择状态"
              @update:value="handleStatusChange"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 6rem">失效日期范围</label>
            <n-select
              v-model="searchParams.expiryDateRange"
              :options="dateRangeOptions"
              placeholder="请选择日期范围"
              @update:value="handleDateRangeChange"
              style="flex: 1;"
            />
          </div>
        </div>
        <!-- 将查询和重置按钮移到第二行右对齐 -->
        <div class="flex justify-end mt-17">
          <n-button type="primary" @click="search">查询</n-button>
          <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
        </div>
      </n-form>
    </div>
    <!-- 表格区域 -->
    <n-data-table :columns="columns" :data="inventoryList" />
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
import { NForm, NFormItem, NInput, NButton, NSelect, NDataTable, NGrid, NCol } from 'naive-ui';
import dayjs from 'dayjs';
import { paginateSize } from '@/settings/table-paginate';
// 引入 fetchInventoryList 方法
import { fetchInventoryList } from '@/service/api/inventory'

// 搜索参数
const searchParams = ref({
  code: '',
  name: '',
  rfid: '',
  spec: '',
  manufacturer: '',
  batch: '',
  brand: '',
  status: '',
  expiryDateRange: null
});

// 状态选项
const statusOptions = [
  { label: '正常', value: '正常' },
  { label: '效期预警', value: '效期预警' },
  { label: 'spd系统已停用', value: 'spd系统已停用' }
];

// 日期范围选项
const dateRangeOptions = [
  { label: '近 7 天', value: '7' },
  { label: '近 30 天', value: '30' },
  { label: '自定义', value: 'custom' }
];

// 处理日期范围选择
const handleDateRangeChange = value => {
  if (value !== 'custom') {
    const endDate = dayjs();
    const startDate = endDate.subtract(parseInt(value), 'day');
    // 这里可以将转换后的日期范围传递给后端
    console.log('选择的日期范围：', startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));
  }
};

// 分页配置
const pagination = ref({
  totalItems: 100,
  pageSize: paginateSize,
  currentPage: 1
});
const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
};
// 修改表格列配置，添加操作列的渲染函数
const columns = [
  {
    title: '序号',
    key: 'index',
// 为了解决 'row' 参数隐式具有 'any' 类型的问题，明确指定 'row' 类型为 'any'
render: (row: any, index: number) => index + 1
  },
  {
    title: '货柜名称',
    key: 'dept.name'
  },
  {
    title: '耗材子编码',
    key: 'code'
  },
  {
    title: '耗材名称',
    key: 'name'
  },
  {
    title: '唯一码',
    key: 'rfid'
  },
  {
    title: '规格型号',
    key: 'spec'
  },
  {
    title: '生产厂家',
    key: 'manufacturer'
  },
  {
    title: '品牌',
    key: 'brand'
  },
  {
    title: '批号',
    key: 'batch'
  },
  {
    title: '生产日期',
    key: 'productionDate'
  },
  {
    title: '失效日期',
    key: 'expiryDate'
  },
  {
    title: '状态',
    key: 'type',

    render: (row: any) => {
      let style = 'display: inline-block; padding: 4px 8px; color: white;';
      switch (row.type) {
        case 'spd系统已停用':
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
  console.log('搜索参数:', searchParams.value);
  try {
    const response = await fetchInventoryList(searchParams.value);
    console.log('API 返回的响应:', response); 
    inventoryList.value = response.data.items; // 假设响应数据在 data 字段中
  } catch (error) {
    console.error('获取库存信息失败:', error);
  }
};

// 处理状态选择变化
const handleStatusChange = value => {
  console.log('选择的状态：', value);
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    code: '',
    name: '',
    rfid: '',
    spec: '',
    manufacturer: '',
    batch: '',
    brand: '',
    status: '',
    expiryDateRange: null
  };
  inventoryList.value = [];
};
// 库存列表
const inventoryList = ref([]);
console.log('inventoryList 定义:', inventoryList);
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
