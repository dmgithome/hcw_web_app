<template>
  <div>
    <!-- 添加标题和图标 -->
    <div class="flex items-center mb-4">
      <n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
      <h2 class="text-xl font-bold">新建申领单</h2>
    </div>
    <!-- 表格区域 -->
    <div class="table-container mt-4 relative">
      <!-- 添加提示文字 -->
      <div class="mb-4">申领耗材种类：2种，总申领数： 100</div>
      <!-- 将按钮移至表格右上方 -->
      <div class="button-container absolute top-0 right-0">
        <n-button type="primary" @click="addOutOfStockMaterial">添加缺货耗材</n-button>
        <n-button type="primary" style="margin-left: 10px;" @click="addOtherMaterial">添加其他耗材</n-button>
      </div>
      <n-data-table :columns="columns" :data="tableData" />
    </div>
    <!-- 添加分页组件 -->
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
    <!-- 添加清空和提交按钮 -->
    <div class="button-container mt-4 flex justify-end">
      <n-button @click="clearApplication">清空申领单</n-button>
      <n-button type="primary" style="margin-left: 10px;" @click="submitApplication">提交申领单</n-button>
    </div>
    <!-- 添加对话框组件 -->
    <Dialog 
      :visible="dialogVisible" 
      :rowData="selectedRowData" 
      @update:visible="dialogVisible = $event"
      @cancel="dialogVisible = false"
      @confirm="handleAddConsumables" 
    />
  </div>
</template>

<script setup lang="ts">
import { ref,h } from 'vue';
import { NButton, NDataTable, NIcon } from 'naive-ui';
import { ShoppingOutlined } from '@vicons/antd'; // 导入图标
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import Dialog from './component/dialog.vue'; // 导入对话框组件
import { NInputNumber } from 'naive-ui';

// 定义对话框显示状态
const dialogVisible = ref(false);
// 定义传递给对话框的行数据
const selectedRowData = ref({});

// 定义一个渲染操作按钮的函数
const renderActionButton = (row, h) => {
  return h(NButton, {
    type: 'primary',
    onClick: () => handleAction(row)
  }, '操作');
};

// 表格列配置
const columns = ref([
  {
    title: '序号',
    key: 'index',
    render: (row, index) => index + 1
  },
  {
    title: '耗材子编码',
    key: 'subCode'
  },
  {
    title: '耗材名称',
    key: 'name'
  },
  {
    title: '规格型号',
    key: 'spec'
  },
  {
    title: '单位',
    key: 'unit'
  },
  {
    title: '货柜库存',
    key: 'stock'
  },
  {
    title: '申领数量',
    key: 'applyQuantity',
    render: (row) => {
      return h(NInputNumber, {
        value: row.applyQuantity,
        'onUpdate:value': (value) => {
          row.applyQuantity = value;
        },
        controlsPosition: 'both', // 将按钮放在两侧
        style: 'width: 100px;' // 设置组件宽度，可根据需求调整
      });
    }
  },
  {
    title: "操作",
    key: "actions",
    render(row: any) {
      return h(
        NButton,
        {
          type: "primary",
          onClick: () => handleApplyStock(row),
        },
        "移除",
      );
    },
  },
]);

// 表格数据
// 添加模拟数据
const tableData = ref([
  {
    subCode: 'HC-001',
    name: '医用外科口罩',
    spec: '50片/盒',
    unit: '盒',
    stock: 200,
    applyQuantity: 50
  },
  {
    subCode: 'HC-002',
    name: '医用酒精棉球',
    spec: '100粒/瓶',
    unit: '瓶',
    stock: 150,
    applyQuantity: 30
  },
  {
    subCode: 'HC-003',
    name: '一次性注射器',
    spec: '5ml',
    unit: '支',
    stock: 300,
    applyQuantity: 20
  }
]);

// 分页配置
const pagination = ref({
  totalItems: 100,
  pageSize: paginateSize,
  currentPage: 1
});

// 处理分页变化
const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
};

// 添加缺货耗材方法
const addOutOfStockMaterial = () => {
  console.log('执行添加缺货耗材逻辑');
  // 这里可以添加实际的添加缺货耗材逻辑
};

// 添加其他耗材方法
const addOtherMaterial = () => {
  console.log('执行添加其他耗材逻辑');
  // 这里可以添加实际的添加其他耗材逻辑
  dialogVisible.value = true; // 显示对话框
};

// 操作按钮点击方法
const handleAction = (row) => {
  console.log('操作按钮点击，当前行数据:', row);
  // 这里可以添加实际的操作逻辑
};

// 清空申领单方法
const clearApplication = () => {
  console.log('执行清空申领单逻辑');
  tableData.value = [];
  // 这里可以添加实际的清空申领单逻辑
};

// 提交申领单方法
const submitApplication = () => {
  console.log('执行提交申领单逻辑，表格数据:', tableData.value);
  // 这里可以添加实际的提交申领单逻辑，例如发送 API 请求
};

// 修改 handleApplyStock 函数
function handleApplyStock(row: Record<string, any>) {
  // 过滤掉当前行的数据
  tableData.value = tableData.value.filter(item => item.subCode !== row.subCode);
  console.log("已移除行数据:", row);
}

// 处理添加耗材
const handleAddConsumables = (selected: any[]) => {
    tableData.value.push(...selected);
};
</script>

<style scoped>
.button-container {
  margin-bottom: 20px;
}
.table-container {
  position: relative;
}
</style>