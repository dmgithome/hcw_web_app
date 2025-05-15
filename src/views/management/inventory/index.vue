<template>
  <div>
    <div class="flex justify-end mb-4">
      <n-button type="primary">整库盘点</n-button>
    </div>
    <h1>库存盘点</h1>
    <n-data-table
      :columns="columns"
      :data="tableData"
    />
    <!-- 添加对话框组件 -->
    <Dialog
      v-model:visible="dialogVisible"
      :rowData="currentRow"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, h } from 'vue';
import { NDataTable, NButton } from 'naive-ui';
// 引入对话框组件
import Dialog from './component/dialog.vue';

// 定义对话框显示状态
const dialogVisible = ref(false);
// 定义当前行数据
const currentRow = ref({});

// 定义重新盘点方法
const handleReInventory = (row: any) => {
  console.log(`开始对 ${row.cabinetName} 进行重新盘点`);
  // 这里可以添加实际的重新盘点逻辑，例如调用 API 等
};

// 处理查看明细点击事件
const handleDetail = (row: any) => {
  currentRow.value = row;
  dialogVisible.value = true;
};

// 表格列配置
const columns = ref([
  { title: '货柜名称', key: 'cabinetName' },
  { title: '库存数量', key: 'stockQuantity' },
  { title: '实盘数量', key: 'actualQuantity' },
  {
    title: '校验结果',
    key: 'verificationResult',
    render: (row: any) => {
      const color = row.verificationResult === '正常' ? 'green' : 'orange';
      return h('span', { style: { color } }, row.verificationResult);
    }
  },
  {
    title: '库存明细对比',
    key: 'stockDetailComparison',
    render: (row: any) => {
      return h('span', { 
        onClick: () => handleDetail(row),
        style: {
          color: 'green',
          textDecoration: 'underline'
        }
      }, row.stockDetailComparison);
    }
  },
  {
    title: '操作',
    key: 'actions',
    render: (row: any) => {
      return h(NButton, { type: 'primary', onClick: () => handleReInventory(row) }, '重新盘点');
    }
  }
]);

// 表格数据示例
const tableData = ref([
  {
    cabinetName: '货柜 A',
    stockQuantity: 100,
    actualQuantity: 98,
    verificationResult: '正常',
    stockDetailComparison: '查看明细>',
    action: '操作按钮'
  },
  {
    cabinetName: '货柜 B',
    stockQuantity: 200,
    actualQuantity: 200,
    verificationResult: '异常',
    stockDetailComparison: '查看明细>',
    action: '操作按钮'
  },
  {
    cabinetName: '货柜 C',
    stockQuantity: 150,
    actualQuantity: 148,
    verificationResult: '正常',
    stockDetailComparison: '查看明细>',
    action: '操作按钮'
  },
  {
    cabinetName: '货柜 D',
    stockQuantity: 250,
    actualQuantity: 250,
    verificationResult: '异常',
    stockDetailComparison: '查看明细>',
    action: '操作按钮'
  },
  {
    cabinetName: '货柜 E',
    stockQuantity: 120,
    actualQuantity: 118,
    verificationResult: '正常',
    stockDetailComparison: '查看明细>',
    action: '操作按钮'
  }
  // 可以添加更多数据
]);
</script>

<style scoped>
/* 可以添加样式 */
</style>