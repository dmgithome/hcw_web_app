<template>
    <n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
        <template #header>
            <div class="flex justify-between items-center w-full">
                <h2 class="text-xl font-bold">查看明细</h2>
                <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
            </div>
        </template>
        <n-card>
            <n-data-table :columns="createColumns()" :row-key="row => row.id"  :data="tableData" @update:checked-row-keys="handleCheck" />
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
            @update:visible="lackVisible = $event"
            :rowData="selectedRowData"
        />
    <!-- 添加 excess 组件 -->
    <excess 
            :visible="excessVisible" 
            @update:visible="excessVisible = $event"
            :rowData="selectedRowData"
        />
</template>

<script setup lang="ts">
import { ref, watch, h } from "vue";
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import type { DataTableColumns } from 'naive-ui'
import { NButton } from 'naive-ui';
import lack from "./lack.vue";
import excess from "./excess.vue";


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

const props = defineProps<{
	visible: boolean;
	rowData: Record<string, any>;
}>();

const emit = defineEmits<{
	(e: "update:visible", value: boolean): void;
	(e: "submit", payload: FormData): void;
	(e: "cancel"): void;
	(e: "confirm", selected: ConsumablesItem[]): void; // 新增事件
}>();

const formData = ref<FormData>({
	user: '',
	applicationNumber: '',
	applicationResults: '',
	type: '',
    listTime: '',
	items: []
});

// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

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
const selectedRowData = ref({});
// 定义校正库存方法
const handleInventoryCorrection = (row: ConsumablesItem) => {
  console.log('执行校正库存操作，耗材 ID:', row.id);
  selectedRowData.value = row;
  if (row.status === '缺失') {
    lackVisible.value = true;
  } else if (row.status === '超量') {
    excessVisible.value = true;
  }
};

// 表格列定义
const createColumns = (): DataTableColumns<ConsumablesItem> => {
  const baseColumns = [
    { 
      title: '序号', 
      key: 'index',
      render: (row: ConsumablesItem | undefined, index: number) => index + 1
    },
    { title: '耗材子编码', key: 'subCode' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'spec' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '品牌', key: 'brand' },
    { title: '单位', key: 'unit' },
    { title: '唯一码', key: 'uniqueCode' },
    { title: '批号', key: 'batch' },
    { title: '状态', key: 'status' }, // 新增状态列
    { 
      title: '操作', 
      key: 'action',
      render: (row: ConsumablesItem) => {
        const buttons = [];
        if (row.status === '缺失' || row.status === '超量') {
          buttons.push(
            h(NButton, { 
              type: 'primary',
              onClick: () => handleInventoryCorrection(row)
            }, { default: () => '校正库存' })
          );
        }
        return h('div', { class: 'flex gap-2' }, buttons);
      }
    }
  ];
  return baseColumns;
};

// 添加模拟数据时补充状态字段
const tableData = ref([
  {
    id: 1,
    subCode: '001',
    name: '耗材 A',
    spec: '规格 1',
    batch: '批号 1',
    manufacturer: '厂家 A',
    brand: '品牌 A',
    returnQuantity: 10,
    cabinetName: '货柜 2',
    unit: '个', 
    uniqueCode: '唯一码 A',
    status: '正常' // 新增状态数据
  },
  {
    id: 2,
    subCode: '002',
    name: '耗材 B',
    spec: '规格 2',
    batch: '批号 2',
    manufacturer: '厂家 B',
    brand: '品牌 B',
    returnQuantity: 5,
    cabinetName: '货柜 1',
    unit: '个',
    uniqueCode: '唯一码 B',
    status: '缺失' // 新增状态数据
  },
  {
    id: 3,
    subCode: '003',
    name: '耗材 C',
    spec: '规格 3',
    batch: '批号 3',
    manufacturer: '厂家 C',
    brand: '品牌 C',
    returnQuantity: 8,
    cabinetName: '货柜 3',
    unit: '个',
    uniqueCode: '唯一码 C',
    status: '超量' // 新增状态数据
  }
]);
const handleCheck = (keys: (string | number)[]) => {
    checkedRowKeys.value = keys as string[];
};

// 确认选择
const handleConfirm = () => {
    console.log('当前选中的行键:', checkedRowKeys.value); // 打印选中的行键
    console.log('表格数据:', tableData.value); // 打印表格数据
    const selected = tableData.value.filter(item => {
        const idStr = String(item.id);
        console.log(`尝试匹配行键: ${idStr}，当前选中行键列表: ${checkedRowKeys.value}`);
        return checkedRowKeys.value.includes(idStr);
    });
    console.log('选中行的数据:', selected); // 打印选中行的数据
    emit('confirm', selected);
    emit('update:visible', false);
    checkedRowKeys.value = []; // 清空选中
};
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

const handleCancel = () => {
    emit('update:visible', false);
    emit('cancel');
};
// 定义提交申领单方法
const handleSubmit = () => { 
  console.log('执行提交申领单操作');
  emit('submit', formData.value);
  emit('update:visible', false);
  checkedRowKeys.value = []; // 清空选中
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
