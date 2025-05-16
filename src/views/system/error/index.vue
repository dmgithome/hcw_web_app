<template>
    <div>
      <!-- 搜索框区域 -->
      <div class="query-area">
        <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
          <div class="grid grid-cols-6 gap-6">
            <!-- 删除取用人、取用货柜、取用单号搜索框 -->
            <div class="flex items-center">
              <!-- 取用日期标签和日期选择器容器 -->
              <div class="flex items-center">
                <label class="mr-2" style="width: 4rem">异常日期</label>
                <!-- 修改 type 为 daterange -->
                <n-date-picker
                  v-model:value="searchParams.takeDate"
                  type="daterange"
                  placeholder="请选择日期范围"
                  :disabled-date="disableFutureDate"
                  style="width: 220px;"
                />
              </div>
              <!-- 今日、本周、查询和重置按钮容器 -->
              <div class="flex items-center ml-4">
                <n-button type="primary" style="margin-left: 20px" @click="setTodayRange">今日</n-button>
                <n-button type="primary" style="margin-left: 15px" @click="setYesterdayRange">本周</n-button>
                <n-button type="primary" style="margin-left: 20px" @click="search">查询</n-button>
                <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
              </div>
            </div>
          </div>
        </n-form>
      </div>
      <div class="mt-2">
          <n-button type="primary" @click="refreshTable">刷新</n-button>
        </div>
      <!-- 表格区域 -->
      <div class="mt-4">
        <n-data-table :columns="columns" :data="tableData" />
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
  import { ref, h } from 'vue';
  import { NForm, NFormItem, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
  import TablePaginate from '@/components/common/table-paginate.vue';
  import { paginateSize } from '@/settings/table-paginate';
  import dayjs from 'dayjs';
  
  // 搜索参数，删除取用人、取用货柜、取用单号相关参数
  const searchParams = ref({
    takeDate: null // 现在支持日期范围数组
  });
  
  // 删除取用人选项和取用货柜选项
  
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
  
  // 表格列配置
  const columns = ref([
      {
        title: '序号',
        key: 'index',
        render: (row, index) => index + 1
      },
      {
        title: '货柜名称',
        key: 'cabinet'
      },
      {
        title: '异常时间',
        key: 'abnormalTime' 
      },
      {
        title: '异常原因',
        key: 'abnormalReason' 
      },
      {
        title: '错误异常状态码',
        key: 'errorStatusCode' 
      },
      {
        title: '异常类型',
        key: 'abnormalType' 
      },
      {
        title: '异常位置',
        key: 'abnormalLocation'
      }
  ]);
  
  // 表格数据
  const tableData = ref([
    {
      abnormalTime: '2024-07-01 09:00:00',
      abnormalReason: '货柜故障',
      errorStatusCode: '1001',
      abnormalType: '门锁异常',
      abnormalLocation: '货柜A-门1',
      cabinet: 'cabinet1'
    },
    {
      abnormalTime: '2024-07-02 10:30:00',
      abnormalReason: '货柜损坏',
      errorStatusCode: '1002',
      abnormalType: '门架异常',
      abnormalLocation: '货柜B-门2',
      cabinet: 'cabinet2'
    }
  ]);
  
  // 查询方法
  const search = () => {
    console.log('搜索参数:', searchParams.value);
    // 这里执行实际的查询逻辑
  };
  
  // 重置方法，删除取用人、取用货柜、取用单号相关参数
  const resetSearch = () => {
    searchParams.value = {
      takeDate: null
    };
  };
  
  // 设置日期为今日
  const setToday = () => {
    searchParams.value.takeDate = dayjs().toDate();
  };
  
  // 设置日期为昨日
  const setYesterday = () => {
    searchParams.value.takeDate = dayjs().subtract(1, 'day').toDate();
  };
  
  // 设置日期范围为今日
  const setTodayRange = () => {
    const today = dayjs().startOf('day');
    searchParams.value.takeDate = [today.toDate(), today.toDate()];
  };
  
  // 设置日期范围为昨日
  const setYesterdayRange = () => {
    const yesterday = dayjs().subtract(1, 'day').startOf('day');
    searchParams.value.takeDate = [yesterday.toDate(), yesterday.toDate()];
  };
  
  // 修改禁用未来日期函数以支持日期范围
  const disableFutureDate = (timestamp: number) => {
    const today = new Date().setHours(0, 0, 0, 0);
    return timestamp > today;
  };
  
  // 定义对话框显示状态和当前行数据
  const dialogVisible = ref(false);
  const currentRow = ref({});
  
  // 处理详情点击
  const handleDetail = (row) => {
    console.log('查看详情:', row);
    currentRow.value = row;
    dialogVisible.value = true;
  };
  // 添加刷新表格的方法
  const refreshTable = () => {
      console.log('执行表格刷新逻辑');
      // 这里执行实际的表格刷新逻辑，例如重新获取数据
    };
  </script>
  
  <style scoped>
  .query-area {
    margin-bottom: 20px;
  }
  </style>
  