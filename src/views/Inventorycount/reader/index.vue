<template>
  <div>
    <div class="">
      <h2 class="text-xl font-bold" style="font-size: 24px !important">读码库存盘点</h2>
    </div>
    <!-- 使用 flex 布局 -->
    <div class="flex-4 p-4">
      <div class="flex justify-end mb-4">
        <n-button type="primary" @click="handleStocktaking">开始读码盘点</n-button>
      </div>
      <!-- 将Dialog组件移至根级别，确保模态框正确显示 -->
      <StocktakingDialog
        v-if="!showResultTable"
        :row-data="currentRow"
        @confirm="handleDialogConfirm"
        @update:visible="val => (dialogVisible = val)"
      />

      <Dialog
        v-model:visible="dialogVisible"
        :row-data="currentRow"
        @submit="handleDialogSubmit"
        @update:rowData="handleRowDataUpdate"
      />
    </div>
    <div v-if="showResultTable" class="w-full px-4">
      <div class="-ml-4 mr-0">
        <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, h, onMounted, onUnmounted, computed } from 'vue';
import { NDataTable, NButton, useMessage } from 'naive-ui';
// 引入对话框组件
import { debounce } from 'lodash-es';
import { useAuthStore, useDeviceStore, useSystemStore } from '@/store';
import { ManagementInventory } from '@/typings/stock.d';
import { batchInventoryAPI, stockCheckApi } from '@/service/api';
import { createTableHeader } from '@/composables/table-header';
import StocktakingDialog from '../reader/component/stocktaking.vue';
import Dialog from '../reader/component/dialog.vue';

const deviceStore = useDeviceStore();
const authStore = useAuthStore();
const systemStore = useSystemStore();
const message = useMessage();
const duration = computed(() => {
  return systemStore.systemSettings?.inventoryCountingTime || 5;
});

// 定义对话框显示状态
const dialogVisible = ref(false);
const stocktakingDialogVisible = ref(false); // 新增控制StocktakingDialog显示的变量

// 库存盘点
const handleStocktaking = () => {
  console.log('handleStocktaking called');
  // dialogVisible.value = true;
  stocktakingDialogVisible.value = true; // 打开StocktakingDialog
  showResultTable.value = false; // 确保在打开弹窗时隐藏结果表格
};

// 定义当前行数据
const currentRow = ref<ManagementInventory.InventoryResult>({
  cabinetName: '',
  stockNum: 0,
  realStockNum: 0,
  validateResult: ManagementInventory.ValidateResult.Normal,
  detailData: []
});

// 添加事件处理函数
const handleDialogSubmit = (validatedData: ManagementInventory.InventoryResult) => {
  // 通过ID查找对应记录
};
// 处理查看明细点击事件
const handleDetail = (row: ManagementInventory.InventoryResult) => {
  currentRow.value = row;
  dialogVisible.value = true;
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('货柜名称'), key: 'cabinetName' },
  {
    title: () => createTableHeader('库存数量'),
    key: 'stockNum',
    render: (row: ManagementInventory.InventoryResult) => h('span', row.stockNum)
  },
  {
    title: () => createTableHeader('实盘数量'),
    key: 'realStockNum',
    render: (row: ManagementInventory.InventoryResult) => h('span', row.realStockNum)
  },
  {
    title: () => createTableHeader('校验结果'),
    key: 'validateResult',
    render: (row: ManagementInventory.InventoryResult) => {
      const color = row.validateResult === ManagementInventory.ValidateResult.Normal ? 'green' : 'orange';
      const text = row.validateResult === ManagementInventory.ValidateResult.Normal ? '正常' : '异常';
      return h('span', { style: { color } }, text);
    }
  },
  {
    title: () => createTableHeader('差异明细'),
    key: 'detailData',
    render: (row: ManagementInventory.InventoryResult) => {
      return h(
        'span',
        {
          onClick: () => handleDetail(row),
          style: { color: 'green', textDecoration: 'underline', cursor: 'pointer' }
        },
        `查看 ${row.detailData.length} 条明细`
      );
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: (row: any) => {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: e => {
            e.stopPropagation();
            showResultTable.value = false; // 隐藏结果表格
            // dialogVisible.value = true; // 显示盘点对话框
            currentRow.value = row; // 设置当前行数据
            message.info(`正在重新盘点 ${row.cabinetName}`);
          }
        },
        '重新读码盘点'
      );
    }
  }
]);

// 表格数据示例
const tableData = ref<ManagementInventory.InventoryResult[]>([]);

// 模拟货柜在线情况数据

onMounted(() => {
  systemStore.updateInventoryType('validate');
});

onUnmounted(() => {
  systemStore.updateInventoryType('other');
});

// 添加确认事件处理函数
const showResultTable = ref(false);

const handleDialogConfirm = (inventoryResult: ManagementInventory.InventoryResult) => {
  // 查找表格中是否已有该货柜数据
  const existingIndex = tableData.value.findIndex(item => item.cabinetName === inventoryResult.cabinetName);

  if (existingIndex > -1) {
    // 更新现有数据
    tableData.value[existingIndex] = inventoryResult;
  } else {
    // 添加新数据
    tableData.value.push(inventoryResult);
  }
  showResultTable.value = true;
  dialogVisible.value = false;
  message.success('盘点数据已更新');
};

// 添加处理函数
const handleRowDataUpdate = (updatedData: ManagementInventory.InventoryResult) => {
  const index = tableData.value.findIndex(item => item.cabinetName === updatedData.cabinetName);
  if (index !== -1) {
    tableData.value.splice(index, 1, updatedData);
  }
};
</script>

<style scoped>
/* 定义 flex 布局 */
.flex-4 {
  flex: 4;
}

.flex-1 {
  flex: 1;
}

.border-l {
  border-left: 1px solid #e5e7eb;
}

/* 深色模式覆盖 */
.dark .border-l {
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  border-right: 1px solid #3f3f44;
}
</style>
