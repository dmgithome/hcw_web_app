<template>
    <div>
      <!-- 搜索框区域 -->
      <div class="query-area">
        <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
          <div class="flex items-center">
            <label class="mr-2" style="width: 4rem">唯一码</label>
            <n-input v-model="searchParams.takeNumber" placeholder="请输入" style="width: 170px;" />
            <n-button type="primary" @click="search" class="ml-4">查询</n-button>
            <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
          </div>
        </n-form>
      </div>
      <!-- 添加描述组件 -->
      <n-descriptions :column="8">
        <n-descriptions-item label="耗材子编码">xxx</n-descriptions-item>
        <n-descriptions-item label="耗材名称">xxx</n-descriptions-item>
        <n-descriptions-item label="规格型号">xxx</n-descriptions-item>
        <n-descriptions-item label="生产厂家">xx</n-descriptions-item>
        <n-descriptions-item label="品牌">xxxx</n-descriptions-item>
        <n-descriptions-item label="单位">xxx</n-descriptions-item>
        <n-descriptions-item label="唯一码">xx</n-descriptions-item>
        <n-descriptions-item label="批号">xxx</n-descriptions-item>
      </n-descriptions>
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
  import { NForm, NFormItem, NInput, NButton, NSelect, NDataTable, NDatePicker, NDescriptions, NDescriptionsItem } from 'naive-ui';
  import TablePaginate from '@/components/common/table-paginate.vue';
  import { paginateSize } from '@/settings/table-paginate';
  import dayjs from 'dayjs';
  
  // 搜索参数，只保留唯一码相关
  const searchParams = ref({
    takeNumber: ''
  });
  
  // 删除取用人选项、取用货柜选项相关代码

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
  // 修改表格列配置
  const columns = ref([
      {
          title: '序号',
          key: 'index',
          render: (row, index) => index + 1
      },
      {
          title: '操作时间',
          // 假设使用开门时间作为操作时间，可根据实际情况修改
          key: 'openTime' 
      },
      {
          title: '操作人',
          key: 'user'
      },
      {
          title: '操作类型',
          // 假设使用取用类型作为操作类型，可根据实际情况添加对应字段
          key: 'type' 
      },
      {
          title: '操作货柜',
          key: 'cabinet'
      },
      {
          title: '操作记录单据编号',
          key: 'takeNumber'
      }
  ]);
  
  // 表格数据
  // 定义操作类型选项
  const typeOptions = ref([
    { label: "取用", value: "take" },
    { label: "归还", value: "return" },
    { label: "退库", value: "stockReturn" }
  ]);
  
  // 更新表格数据，添加 type 字段
  const tableData = ref([
    {
      takeNumber: 'T001',
      user: 'user1',
      openTime: '2024-07-01 09:00:00',
      closeTime: '2024-07-01 09:10:00',
      totalCount: 10,
      cabinet: 'cabinet1',
      type: 'take' // 操作类型为取用
    },
    {
      takeNumber: 'T002',
      user: 'user2',
      openTime: '2024-07-02 10:30:00',
      closeTime: '2024-07-02 10:40:00',
      totalCount: 5,
      cabinet: 'cabinet2',
      type: 'return' // 操作类型为归还
    }
  ]);
  
  // 查询方法
  const search = () => {
    console.log('搜索参数:', searchParams.value);
    // 这里执行实际的查询逻辑
  };
  
  // 重置方法，只重置唯一码
  const resetSearch = () => {
    searchParams.value = {
      takeNumber: ''
    };
  };
  
  // 删除设置日期相关方法

  // 定义对话框显示状态和当前行数据
  const dialogVisible = ref(false);
  const currentRow = ref({});
  
  // 处理详情点击
  const handleDetail = (row) => {
    console.log('查看详情:', row);
    currentRow.value = row;
    dialogVisible.value = true;
  };

  </script>
  
  <style scoped>
  .query-area {
    margin-bottom: 20px;
  }
  </style>
  