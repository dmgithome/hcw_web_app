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
                <label class="mr-2" style="width: 5rem">异常日期</label>
                <!-- 修改 type 为 daterange -->
                <n-date-picker
                  v-model:value="searchParams.date"
                  type="daterange"
                  placeholder="请选择日期范围"
                  :disabled-date="disableFutureDate"
                  style="width: 270px;"
                  clearable
                />
              </div>
              <!-- 今日、昨日、查询和重置按钮容器 -->
              <div class="flex items-center ml-4">
                <n-button type="primary" style="margin-left: 20px" @click="setTodayRange">今日</n-button>
                <n-button type="primary" style="margin-left: 15px" @click="setYesterdayRange">昨日</n-button>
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
  import TablePaginate from '@/components/common/table-paginate.vue';
  import { paginateSize } from '@/settings/table-paginate';
  import dayjs from 'dayjs';
  import { fetchExceptionRecordList } from '@/service/api/system';
  import { SystemManagement } from '~/src/typings/api';
  import { createTableHeader } from '@/composables/table-header';
  
  const searchParams = ref({
    date: null as unknown as [number, number] | null, // 初始化为null
    page: 1,
    pagesize: 10
  });
  
  
  // 分页配置
  const pagination = ref({
    totalItems: 0,
    pageSize: paginateSize,
    currentPage: 1
  });
  
  // 表格列配置
  const columns = ref([
      {
        title: () => createTableHeader('序号'),
        key: 'index',
render: (_: unknown, index: number) => index + 1
      },
      {
        title: () => createTableHeader('货柜名称'),
        key: 'cabinet.name'
      },
      {
        title: () => createTableHeader('异常时间'),
        key: 'time' 
      },
      {
        title: () => createTableHeader('异常原因'),
        key: 'reason' 
      },
      {
        title: () => createTableHeader('错误异常状态码'),
        key: 'status' 
      },
      {
        title: () => createTableHeader('异常类型'),
        key: 'type' 
      },
      {
        title: () => createTableHeader('异常位置'),
        key: 'position'
      }
  ]);
  
  // 表格数据
  const tableData = ref<SystemManagement.ExceptionRecordList[]>([]);
  
  
  // 修改分页处理函数
  const handlePageChange = (newPage: number) => {
    pagination.value.currentPage = newPage;
    loadData(); // 新增
  }
  
  // 在onMounted中添加初始化加载
  import { onMounted } from 'vue';
  onMounted(() => {
    loadData();
  });
  
  // 查询方法
  const search = () => {
    // 添加分页重置和参数处理逻辑
    pagination.value.currentPage = 1;
    loadData();
  };
  
  // 修改数据加载方法
  const loadData = async () => {
    try {
      const params = {
        ...searchParams.value,
        date: searchParams.value.date?.length === 2 
          ? searchParams.value.date.map(t => dayjs(t).format('YYYY-MM-DD'))
          : [],
        page: pagination.value.currentPage,
        pagesize: pagination.value.pageSize
      };
      
      const result = await fetchExceptionRecordList(params);
      
      if (result.data) {
        tableData.value = result.data.items.map(item => ({
          ...item,
          time: dayjs(item.time).format('YYYY-MM-DD HH:mm:ss')
        }));
        pagination.value.totalItems = result.data.total;
      }
    } catch (error) {
      console.error('数据加载失败:', error);
      window.$message?.error('数据加载失败');
    }
  };
  
  const resetSearch = () => {
    searchParams.value = {
      date: null as unknown as [number, number] | null, // 保持类型一致
      page: 1,
      pagesize: 10
    };
    loadData();
  };
  
  
  // 设置日期范围为今日
  const setTodayRange = () => {
    const today = dayjs().startOf('day');
    searchParams.value.date = [today.startOf('day').valueOf(), today.endOf('day').valueOf()];
  };
  
  const setYesterdayRange = () => {
    const yesterday = dayjs().subtract(1, 'day');
    searchParams.value.date = [yesterday.startOf('day').valueOf(), yesterday.endOf('day').valueOf()];
  };
  
  // 修改禁用未来日期函数以支持日期范围
  const disableFutureDate = (timestamp: number) => {
    const today = new Date().setHours(0, 0, 0, 0);
    return timestamp > today;
  };
  
  // 添加刷新表格的方法
  const refreshTable = () => {
    loadData(); // 直接调用已有数据加载方法
  };
  </script>
  
  <style scoped>
  .query-area {
    margin-bottom: 20px;
  }
  </style>
  