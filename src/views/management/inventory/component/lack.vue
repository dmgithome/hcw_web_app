<template>
    <!-- 修改 style 属性来增大弹窗尺寸 -->
    <n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: 80%; max-width: 1200px;">
        <template #header>
            <div class="flex justify-between items-center w-full">
                <!-- 调整为 flex 布局，让标题和提示文字在一行 -->
                <div class="flex items-center">
                    <h2 class="text-xl font-bold">校正库存</h2>
                    <!-- 减小字体大小 -->
                    <p style="font-size: 0.8em; color: #666; margin-left: 10px;">库存数量少于实盘数量</p>
                </div>
                <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
            </div>
        </template>
        <n-card>
            <!-- 添加当前状态信息 -->
            <div v-if="tableData.length > 0">
                <!-- 修改字体大小 -->
                <p style="text-align: center; font-weight: bold; font-size: 1.2em;">耗材{{ tableData[0].name }}在当前智能柜管理下，但实物缺失，该耗材一码追溯记录如下：</p>
                <p>当前状态：{{ tableData[0].status || '未知' }}</p>
                <n-descriptions :column="8">
                    <n-descriptions-item label="耗材子编码">{{ tableData[0].subCode || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="耗材名称">{{ tableData[0].name || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="规格型号">{{ tableData[0].spec || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="生产厂家">{{ tableData[0].manufacturer || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="品牌">{{ tableData[0].brand || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="单位">{{ tableData[0].unit || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="唯一码">{{ tableData[0].uniqueCode || '无' }}</n-descriptions-item>
                    <n-descriptions-item label="批号">{{ tableData[0].batch || '无' }}</n-descriptions-item>
                </n-descriptions>
            </div>
            <n-data-table :columns="createColumns()" :row-key="row => row.id"  :data="tableData" @update:checked-row-keys="handleCheck" />
            <!-- 修改此处，添加 flex 布局 -->
            <div class="mt-4 flex items-center">
              <span class="mr-2">校正方式：</span>
                <n-select
                    v-model="searchParams.method"
                    :options="methodOptions"
                    placeholder="请选择校正方式"
                    style="width: 170px;"
                />
            </div>
            <!-- 添加校正说明及文本框 -->
            <div class="mt-4">
                <span class="mr-2">校正说明：</span>
                <n-input v-model="correctionDescription" type="textarea" placeholder="请输入校正说明" />
            </div>
        </n-card>
        <!-- 将按钮移到弹窗右下角 -->
        <div class="flex justify-end mt-4 space-x-4 pr-4 pb-4">
            <n-button @click="handleCancel">取消</n-button>
            <!-- 修改按钮文本为确定 -->
            <n-button type="primary" @click="handleSubmit">确定</n-button>
        </div>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h } from "vue";
import type { DataTableColumns } from 'naive-ui'
import { NButton } from 'naive-ui';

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

// 校正方式
const methodOptions = ref([
  { label: "放回耗材", value: "putback" },
  { label: "修正入库记录", value: "modifyinrecord" },
  { label: "修正退回记录", value: "modifyreturnrecord" },
  { label: "删除该耗材记录", value: "deleterecord" },
  // 可根据实际情况添加更多选项
]);

// 定义 searchParams
const searchParams = ref({
    method: ''
});

// 定义校正库存方法
const handleInventoryCorrection = (row: ConsumablesItem) => {
  console.log('执行校正库存操作，耗材 ID:', row.id);
  // 这里可以添加实际的校正库存逻辑
};

// 重新定义表格列
const createColumns = (): DataTableColumns<ConsumablesItem> => {
  const baseColumns = [
    { 
      title: '序号', 
      key: 'index',
      render: (row: ConsumablesItem | undefined, index: number) => index + 1
    },
    { title: '操作时间', key: 'operationTime' },
    { title: '操作人', key: 'operator' },
    { title: '操作类型', key: 'operationType' },
    { title: '操作货柜', key: 'operationCabinet' },
    { title: '操作记录单据编号', key: 'operationRecordNumber' },
    // 删除操作列
  ];
  return baseColumns;
};


// 更新表格项类型
type ConsumablesItem = {
  id: number;
  operationTime: string; // 操作时间
  operator: string; // 操作人
  operationType: string; // 操作类型
  operationCabinet: string; // 操作货柜
  operationRecordNumber: string; // 操作记录单据编号
  subCode: string;
  name: string;
  spec: string;
  manufacturer: string;
  brand: string;
  unit: string;
  uniqueCode: string;
  batch: string;
  status: string; // 新增状态字段
};

// 修改模拟数据，添加 status 字段
const tableData = ref<ConsumablesItem[]>([
  {
    id: 1,
    operationTime: '2024-01-01 10:00:00',
    operator: '张三',
    operationType: '入库',
    operationCabinet: '货柜 2',
    operationRecordNumber: 'REC001',
    subCode: '001',
    name: '耗材 A',
    spec: '规格 1',
    manufacturer: '厂家 A',
    brand: '品牌 A',
    unit: '个',
    uniqueCode: '唯一码 A',
    batch: '批号 1',
    status: '正常'
  },
  {
    id: 2,
    operationTime: '2024-01-02 14:30:00',
    operator: '李四',
    operationType: '出库',
    operationCabinet: '货柜 1',
    operationRecordNumber: 'REC002',
    subCode: '002',
    name: '耗材 B',
    spec: '规格 2',
    manufacturer: '厂家 B',
    brand: '品牌 B',
    unit: '个',
    uniqueCode: '唯一码 B',
    batch: '批号 2',
    status: '异常'
  },
  {
    id: 3,
    operationTime: '2024-01-03 09:15:00',
    operator: '王五',
    operationType: '盘点',
    operationCabinet: '货柜 3',
    operationRecordNumber: 'REC003',
    subCode: '003',
    name: '耗材 C',
    spec: '规格 3',
    manufacturer: '厂家 C',
    brand: '品牌 C',
    unit: '个',
    uniqueCode: '唯一码 C',
    batch: '批号 3',
    status: '正常'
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

const handleCancel = () => {
    emit('update:visible', false);
    emit('cancel');
};

// 定义校正方式和校正说明的响应式数据
const correctionMethod = ref('');
const correctionDescription = ref('');

// 可以在 handleSubmit 方法中使用这些数据
const handleSubmit = () => { 
  console.log('执行提交操作');
  console.log('校正方式:', correctionMethod.value);
  console.log('校正说明:', correctionDescription.value);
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

