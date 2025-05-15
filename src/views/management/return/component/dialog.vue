<template>
    <n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
        <template #header>
            <div class="flex justify-between items-center w-full">
                <h2 class="text-xl font-bold">基础信息</h2>
                <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
            </div>
        </template>
        <n-card>
            <!-- 修改为 flex 布局 -->
            <div class="grid grid-cols-3 gap-4 mb-4">
                <div class="flex items-center">
                    <span class="mr-6">退库人:</span>
                    <n-input v-model="searchParams.returnPerson" placeholder="退库人" style="width: 120px;" />
                </div>
                <div class="flex items-center">
                    <span class="mr-4">退库单号:</span>
                    <n-input v-model="searchParams.returnNumber" placeholder="退库单号" style="width: 120px;" />
                </div>
                <div class="flex items-center">
                    <span class="mr-4">退库时间:</span>
                    <n-input v-model="searchParams.returnTime" placeholder="退库时间" style="width: 120px;" />
                </div>
            </div>
            <!-- 将查询和重置按钮移动到表格上方并右对齐 -->
            <div class="flex justify-end mb-4">
                <n-button @click="handleReset">重置</n-button>
                <n-button type="primary" style="margin-left: 10px" @click="handleSearch">查询</n-button>
            </div>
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
            <n-button @click="handleCancel">取消</n-button>
            <n-button type="primary" @click="handleSubmit">提交退库单</n-button>
        </div>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h } from "vue";
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import type { DataTableColumns } from 'naive-ui'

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

// 定义查询参数
const searchParams = ref({// 修改为新的查询参数
    returnPerson: '',
    returnNumber: '',
    returnTime: ''
});

// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

// 表格字段定义
type ConsumablesItem = {
  id: number;
  cabinetName: string; // 新增货柜名称
  returnQuantity: number; // 新增退库数量
  uniqueCode: string; // 新增唯一码
  subCode: string;
  name: string;  
  spec: string;  
  manufacturer: string;
  brand: string;
  batch: string;

};

// 表格列定义
const createColumns = (): DataTableColumns<ConsumablesItem> => {

  const baseColumns = [
    { type: 'selection' },
    { title: '货柜名称', key: 'cabinetName' },
    { title: '退库数量', key: 'returnQuantity' },
    { title: '唯一码', key: 'uniqueCode' },
    { title: '耗材子编码', key: 'subCode' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'spec' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '品牌', key: 'brand' },
    { title: '批号', key: 'batch' }
  ];
  return baseColumns;
};

// 处理选中行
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




// 定义重新申领方法
const handleReapply = () => {
  // 这里可以添加重新申领的逻辑
  console.log('执行重新申领操作');
};

// 定义查询方法
const handleSearch = () => {
  console.log('执行查询操作，查询参数：', searchParams.value);
  // 这里可以添加实际的查询逻辑
};

// 定义重置方法
const handleReset = () => {
  searchParams.value = {
	subCode: '',
	name: '',
	spec: '',
	manufacturer: '',
	brand: ''
  };
  console.log('执行重置操作');
  // 这里可以添加实际的重置逻辑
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


// 添加模拟数据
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
    uniqueCode: '唯一码 A'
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
    uniqueCode: '唯一码 B'
  },
  // 可以根据需要添加更多模拟数据
]);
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

<script lang="ts">
export { default as Dialog } from './dialog.vue';
</script>
