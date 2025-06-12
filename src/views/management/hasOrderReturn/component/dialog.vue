<template>
	<n-modal :show="visible" @update:show="handleCancel" preset="card" closable style="width: 80%;height: 45rem; margin: 0 auto;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<div class="flex items-center">
					<n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
					<h2 class="text-xl font-bold">有单退库详情</h2>
				</div>
			</div>
		</template>
		<n-card>
			<div class="grid grid-cols-2 gap-4 mb-4">
				<div>
					<strong>退库人:</strong> {{ rowData.user?.name || '' }}
				</div>
				<div>
					<strong>退库单号:</strong> {{ rowData.orderNo || '' }}
				</div>
				<div>
					<strong>退库类型:</strong> {{ rowData.orderType === 'hasOrder' ? '有单退库' : '无单退库' }}
				</div>
				<div>
					<strong>退库原因:</strong> {{ getReasonLabel(rowData.reason) }}
				</div>
			</div>
			<div class="grid grid-cols-1 gap-4 mt-4 mb-4">
				<div>
					<strong>退库时间:</strong> {{ rowData.time || '' }}
				</div>
			</div>
			<n-data-table 
			  :columns="columns" 
			  :data="formData.items" 
			  :max-height="415"
			  class="fixed-header-table"
			/>
			
			<!-- 添加取消和确认退库按钮到表格右下角 -->
			<div class="flex justify-end mt-4 space-x-3">
				<n-button @click="(e: MouseEvent) => handleCancel()">取消</n-button>
				<n-button type="primary" @click="handleConfirmReturn">确认退库</n-button>
			</div>
			
			<!-- 添加提示文字到按钮下方 -->
			<div class="flex justify-end mt-2">
				<div class="text-sm text-gray-500">点击【确认退库】按钮，确认退库信息无误后提交。</div>
			</div>
		</n-card>
	</n-modal>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, watch, toRefs, h } from "vue";
import { ShoppingOutlined } from '@vicons/antd';
import { useMessage, NButton } from 'naive-ui'; // 导入消息组件和按钮组件

// 初始化消息组件
const message = useMessage();

// 定义表单数据类型
interface FormData {
	items: Array<{
		code: string;
		name: string;
		spec: string;
		manufacturer: string;
		brand: string;
		unit: string;
		rfid: string;
		batch: string;
		number: number;
		cabinet?: {
			name: string;
		};
	}>;
}

// 定义props接口
const props = defineProps<{
	visible: boolean;
	rowData: Record<string, any>;
}>();

// 解构props以便在模板中使用
const { visible, rowData } = toRefs(props);

// 定义emit事件
const emit = defineEmits<{
	(e: "update:visible", value: boolean): void;
	(e: "submit", payload: FormData): void;
	(e: "cancel"): void;
	(e: "confirm"): void;
}>();

// 退库原因选项
const reasonOptions = ref([
	{ label: "近效期", value: "nearExpiry" },
	{ label: "已过期", value: "expired" },
	{ label: "其他", value: "other" }
]);

// 初始化表格数据
const formData = ref<FormData>({
	items: []
});

// 获取退库原因标签的方法
const getReasonLabel = (reason: string) => {
	const option = reasonOptions.value.find(opt => opt.value === reason);
	return option?.label || '其他';
};

// 处理确认退库按钮点击事件
const handleConfirmReturn = () => {
	// 这里可以添加确认退库的逻辑，例如调用API提交退库信息
	message.success('退库信息已确认提交');
	
	// 在实际应用中，这里可能需要调用API提交数据
	// 例如：submitReturnOrderApi(formData.value);
	
	// 触发confirm事件，通知父组件进行步骤切换
	emit('confirm');
	
	// 提交成功后关闭对话框
	handleCancel();
};

// 处理取消/关闭对话框
const handleCancel = (value?: boolean) => {
	// 如果是通过n-modal的@update:show触发，value会是false
	// 如果是手动调用，则直接设置为false
	const newValue = value !== undefined ? value : false;
	emit("update:visible", newValue);
	if (!newValue) {
		emit("cancel");
	}
};

// 定义表格列
const columns = [
	{
		title: '退库货柜',
		key: 'cabinet.name'
	},
	{
		title: '耗材子编码',
		key: 'code'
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
		title: '生产厂家',
		key: 'manufacturer'
	},
	{
		title: '品牌',
		key: 'brand'
	},
	{
		title: '单位',
		key: 'unit'
	},
	{
		title: '唯一码',
		key: 'rfid'
	},
	{
		title: '批号',
		key: 'batch'
	},
	{
		title: '退库数量',
		key: 'number'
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
];

// 处理移除行数据的函数
const handleApplyStock = (row: any) => {
	// 从表格数据中移除指定行
	formData.value.items = formData.value.items.filter(item => 
		item.code !== row.code || item.rfid !== row.rfid
	);
	console.log('已移除行数据:', row);
	message.success('已移除该项退库记录');
};

// 监听props变化，当对话框打开且有数据时更新表格数据
watch(visible,
	(isVisible) => {
		if (isVisible) {
			// 对话框打开时，更新表格数据
			if (rowData.value && rowData.value.items) {
				formData.value.items = rowData.value.items;
				console.log('对话框打开，加载数据:', rowData.value.items.length, '条记录');
			} else {
				formData.value.items = [];
				console.log('对话框打开，但没有数据');
			}
		} else {
			// 对话框关闭时，清空数据
			formData.value.items = [];
			console.log('对话框关闭，清空数据');
		}
	}
);

// 监听rowData变化，确保数据同步
watch(rowData,
	(newRowData) => {
		if (visible.value && newRowData && newRowData.items) {
			formData.value.items = newRowData.items;
			console.log('rowData变化，更新表格数据:', newRowData.items.length, '条记录');
		}
	},
	{ deep: true }
);
</script>

<style>
/* 确保表格样式正确 */
.fixed-header-table .n-data-table-thead {
	position: sticky;
	top: 0;
	z-index: 1;
}

/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
	display: block !important;
	opacity: 1 !important;
	visibility: visible !important;
	z-index: 1000 !important;
}
</style>