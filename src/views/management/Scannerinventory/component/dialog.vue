<template>
  <!-- 模板部分保持不变 -->
  <n-modal :show="visible" preset="card" closable style="width: fit-content" @update:show="handleCancel">
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">查看明细</h2>
        <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
      </div>
    </template>
    <n-card>
      <n-data-table :columns="createColumns()" :row-key="row => row.id" :data="pagedData" />
    </n-card>
    <!-- 添加分页组件 -->
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
    <!-- 将按钮移到弹窗右下角 -->
    <div class="flex justify-end mt-4 space-x-4 pr-4 pb-4">
      <!-- 修改按钮文本为返回 -->
      <n-button type="primary" @click="handleCancel">返回</n-button>
    </div>
  </n-modal>
  <!-- 添加 lack 组件 -->
  <lack
    :visible="lackVisible"
    :row-data="selectedRowData"
    :cabinet-name="props.rowData.cabinetName"
    @update:visible="lackVisible = $event"
    @submit="payload => handleSubmit(payload)"
  />
  <!-- 添加 excess 组件 -->
  <excess
    :visible="excessVisible"
    :row-data="selectedRowData"
    :cabinet-name="props.rowData.cabinetName"
    @update:visible="excessVisible = $event"
    @submit="payload => handleSubmit(payload)"
  />
</template>

<script setup lang="ts">
import { ref, watch, h, computed, nextTick } from 'vue'; // 添加 computed 导入
import type { DataTableColumns } from 'naive-ui';
import { NButton, useMessage } from 'naive-ui';
import { method } from 'lodash-es';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { ManagementInventory } from '@/typings/stock.d';
import { createTableHeader } from '@/composables/table-header';
import lack from './lack.vue';
import excess from './excess.vue';

interface FormData {
  user: string;
  type: string;
  applicationNumber: string;
  applicationResults: string;
  listTime: string;
  items: Array<{
    subCode: string;
    name: string;
    spec: string;
    manufacturer: string;
    brand: string;
    unit: string;
    uniqueCode: string;
    batchNumber: string;
    quantity: number;
  }>;
}
const message = useMessage();
const props = defineProps<{
  visible: boolean;
  rowData: ManagementInventory.InventoryResult; // 使用本地定义的类型
}>();
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: ManagementInventory.InventoryResult): void; // 使用完整类型
  (e: 'cancel'): void;
  (e: 'confirm', selected: ConsumablesItem[]): void;
  (e: 'update:rowData', rowData: ManagementInventory.InventoryResult): void;
}>();

// 表格字段定义
type ConsumablesItem = {
  id: number;
  cabinetName: string;
  uniqueCode: string;
  subCode: string;
  name: string;
  spec: string;
  manufacturer: string;
  brand: string;
  batch: string;
  unit: string;
  status: string; // 新增状态字段
};

// 控制 lack 组件的显示与隐藏
const lackVisible = ref(false);
// 控制 excess 组件的显示与隐藏
const excessVisible = ref(false);

// 存储选中行的数据
const selectedRowData = ref<ManagementInventory.DetailDatum>(); // 添加明确类型定义

const handleInventoryCorrection = (row: ManagementInventory.DetailDatum) => {
  console.log('完整行数据:', JSON.stringify(row, null, 2));
  selectedRowData.value = row; // 已正确传递行数据
  if (row.checkStatus === 'missingData') {
    lackVisible.value = true;
  } else if (row.checkStatus === 'overData') {
    excessVisible.value = true;
  }
};
// 表格列定义
// 修复2：更新列定义
const createColumns = (): DataTableColumns<ManagementInventory.DetailDatum> => {
  return [
    {
      title: () => createTableHeader('序号'),
      key: 'index',
      render: (row: ManagementInventory.DetailDatum | undefined, index: number) => index + 1
    },
    { title: () => createTableHeader('耗材子编码'), key: 'code' },
    { title: () => createTableHeader('耗材名称'), key: 'name' },
    { title: () => createTableHeader('规格型号'), key: 'spec' },
    { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
    { title: () => createTableHeader('品牌'), key: 'brand' },
    { title: () => createTableHeader('单位'), key: 'unit' },
    { title: () => createTableHeader('唯一码'), key: 'rfid' }, // 对应rfid字段
    { title: () => createTableHeader('批号'), key: 'batch' },
    {
      title: () => createTableHeader('状态'),
      key: 'status',
      render: (row: ManagementInventory.DetailDatum) => {
        const statusMap = {
          [ManagementInventory.CheckStatus.MissingData]: '缺失',
          [ManagementInventory.CheckStatus.Normal]: '正常',
          [ManagementInventory.CheckStatus.OverData]: '超量'
        };
        return h('span', statusMap[row.checkStatus] || '未知状态');
      }
    },
    {
      title: () => createTableHeader('操作'), // 修改 key 避免重复
      key: 'operations',
      render: (row: ManagementInventory.DetailDatum) => {
        const buttons = [];
        if (row.checkStatus === 'missingData' || row.checkStatus === 'overData') {
          buttons.push(
            h(
              NButton,
              {
                type: 'primary',
                onClick: () => handleInventoryCorrection(row)
              },
              { default: () => '校正库存' }
            )
          );
        }
        return h('div', { class: 'flex gap-2' }, buttons);
      }
    }
  ];
};

// 分页配置
const pagination = ref({
  totalItems: 0, // 初始化为0，通过watch设置
  pageSize: paginateSize,
  currentPage: 1
});

watch(
  () => props.rowData,
  newVal => {
    if (newVal) {
      // 重置分页到第一页
      pagination.value.currentPage = 1;
      // 更新总条目数
      pagination.value.totalItems = newVal.detailData?.length || 0;
    }
  },
  { immediate: true }
);

// 计算当前页数据
const pagedData = computed(() => {
  const start = (pagination.value.currentPage - 1) * paginateSize;
  const end = start + paginateSize;
  return props.rowData?.detailData?.slice(start, end) || [];
});

// 处理分页变化
const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
};

const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
  emit('update:rowData', props.rowData);
};
// 定义提交申领单方法
const handleSubmit = (payload: { method: string; rfid: string; type: string }) => {
  console.log('提交数据:', payload);
  // 查找匹配的耗材记录
  const targetIndex = props.rowData.detailData?.findIndex(item => item.rfid === payload.rfid);

  if (targetIndex !== undefined && targetIndex >= 0) {
    // 创建新数组保持响应性
    const newData = [...props.rowData.detailData];

    // 根据状态更新详情数据  超量-取用
    if (payload.method === 'disappear') {
      props.rowData.realStockNum -= 1;
      // 正确过滤并更新数据 在props.rowData.detailData 中移除对应的记录
      props.rowData.detailData = props.rowData.detailData.filter(item => item.rfid !== payload.rfid);
    } else if (payload.method === 'modify') {
      // 超量 - 修正记录
      props.rowData.stockNum += 1;
      newData[targetIndex] = {
        ...newData[targetIndex],
        checkStatus: ManagementInventory.CheckStatus.Normal
      };
      props.rowData.detailData = newData;
    } else if (payload.method === 'putback') {
      // 放回
      props.rowData.realStockNum += 1;
      newData[targetIndex] = {
        ...newData[targetIndex],
        checkStatus: ManagementInventory.CheckStatus.Normal
      };
      props.rowData.detailData = newData;
    } else if (payload.method === 'delete' || payload.method === 'errortake') {
      // 缺失 - 删除记录,异常取用

      props.rowData.detailData = props.rowData.detailData.filter(item => item.rfid !== payload.rfid);
      props.rowData.stockNum = props.rowData.detailData.length;
      nextTick(() => {
      pagination.value.totalItems = props.rowData.detailData.length;
     })
     
    }

    // 判断当前盘点数量和实际库存数量是否一致
    if (props.rowData.stockNum === props.rowData.realStockNum) {
      props.rowData.validateResult = 'normal' as ManagementInventory.ValidateResult;
    }
  }
};
</script>

<style>
/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>
