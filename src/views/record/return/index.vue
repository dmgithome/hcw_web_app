<template>
    <div>
      <!-- 搜索框区域 -->
      <div class="query-area">
        <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
          <div class="grid grid-cols-6 gap-6">
            <div class="flex items-center">
              <label class="mr-2" style="width: 3rem">归还人</label>            <!-- 设置下拉框宽度 -->
              <n-select
                v-model="searchParams.user"
                :options="userOptions"
                placeholder="请选择归还人"
                style="width: 170px;"
              />
            </div>
            <div class="flex items-center">
              <label class="mr-2" style="width: 4rem">归还货柜</label>
              <!-- 设置下拉框宽度 -->
              <n-select
                v-model="searchParams.cabinet"
                :options="cabinetOptions"
                placeholder="请选择归还货柜"
                style="width: 170px;"
              />
            </div>
            <div class="flex items-center">
              <label class="mr-2" style="width: 4rem">归还单号</label>
              <!-- 设置输入框宽度 -->
              <n-input v-model="searchParams.takeNumber" placeholder="请输入归还单号" style="width: 170px;" />
            </div>
            <div class="flex items-center">
              <!-- 归还日期标签和日期选择器容器 -->
              <div class="flex items-center">
                <label class="mr-2" style="width: 4rem">归还日期</label>
                <!-- 修改 type 为 daterange -->
                <n-date-picker
                  v-model:value="searchParams.takeDate"
                  type="daterange"
                  placeholder="请选择日期范围"
                  :disabled-date="disableFutureDate"
                  style="width: 220px;"
                />
              </div>
              <!-- 今日和昨日按钮容器 -->
              <div class="flex items-center ml-4">
                <n-button type="primary" style="margin-left: 20px" @click="setTodayRange">今日</n-button>
                <n-button type="primary" style="margin-left: 15px" @click="setYesterdayRange">昨日</n-button>
              </div>
            </div>
          </div>
          <!-- 将查询和重置按钮移到新的一行并右对齐 -->
          <div class="flex justify-end mt-18">
            <n-button type="primary" @click="search">查询</n-button>
            <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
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
      <!-- 添加对话框组件 -->
      <HandleDialog
        v-model:visible="dialogVisible"
        :rowData="currentRow"
      />
    </div>
  </template>
  
  <script setup lang="tsx">
  import { ref, h } from 'vue';
  import { NForm, NFormItem, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
  import TablePaginate from '@/components/common/table-paginate.vue';
  import { paginateSize } from '@/settings/table-paginate';
  import HandleDialog from "./component/dialog.vue";
  import dayjs from 'dayjs';
  
  // 搜索参数
  const searchParams = ref({
    user: '',
    cabinet: '',
    takeNumber: '',
    takeDate: null // 现在支持日期范围数组
  });
  
  // 归还人选项
  const userOptions = ref([
    { label: "用户1", value: "user1" },
    { label: "用户2", value: "user2" },
    // 可根据实际情况添加更多选项
  ]);
  
  // 归还货柜选项
  const cabinetOptions = ref([
    { label: "货柜1", value: "cabinet1" },
    { label: "货柜2", value: "cabinet2" },
    // 可根据实际情况添加更多选项
  ]);
  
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
      title: '归还单号',
      key: 'takeNumber'
    },
    {
      title: '归还人',
      key: 'user'
    },
    {
      title: '开门时间',
      key: 'openTime'
    },
    {
      title: '关门时间',
      key: 'closeTime'
    },
    {
      title: '归还总数',
      key: 'totalCount'
    },
    {
      title: '归还货柜',
      key: 'cabinet'
    },
    {
      title: '操作',
      key: 'actions',
      render: row => {
        return h(
          NButton,
          {
            type: 'primary',
            onClick: () => handleDetail(row)
          },
          '详情'
        );
      }
    }
  ]);
  
  // 表格数据
  const tableData = ref([
    {
      takeNumber: 'T001',
      user: 'user1',
      openTime: '2024-07-01 09:00:00',
      closeTime: '2024-07-01 09:10:00',
      totalCount: 10,
      cabinet: 'cabinet1'
    },
    {
      takeNumber: 'T002',
      user: 'user2',
      openTime: '2024-07-02 10:30:00',
      closeTime: '2024-07-02 10:40:00',
      totalCount: 5,
      cabinet: 'cabinet2'
    }
  ]);
  
  // 查询方法
  const search = () => {
    console.log('搜索参数:', searchParams.value);
    // 这里执行实际的查询逻辑
  };
  
  // 重置方法
  const resetSearch = () => {
    searchParams.value = {
      user: '',
      cabinet: '',
      takeNumber: '',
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
  