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
					<strong>退库人:</strong> {{ userName || rowData.user?.name || '' }}
				</div>
				<div>
					<strong>退库单号:</strong> {{ rowData.orderNo || '' }}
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
import { ref, watch, toRefs, h, computed, onMounted, onUnmounted } from "vue";
import { ShoppingOutlined } from '@vicons/antd';
import { useMessage, NButton } from 'naive-ui'; // 导入消息组件和按钮组件
import { submitHasOrderReturnApi } from '~/src/service'; // 导入API函数
import { useAuthStore } from '@/store'; // 导入store
import type { ManagementOutbound } from '@/typings/stock'; // 导入类型定义

// 初始化消息组件
const message = useMessage();

// 初始化store
const authStore = useAuthStore();

// 获取用户信息
const userId = computed(() => authStore.userInfo?.userId);
const userName = computed(() => authStore.userInfo?.userName);

// 定义表单数据类型
interface FormData {
	items: Array<{
		id?: number;
		code: string;
		name: string;
		spec: string;
		manufacturer: string;
		brand: string;
		unit: string;
		rfid: string;
		batch: string;
		number: number;
		cabinetID?: number;
		cabinet?: {
			name: string;
		};
	}>;
}

// 定义props接口
const props = defineProps<{
	visible: boolean;
	rowData: Record<string, any>;
	warehouseName?: string; // 仓库名称
	formData?: any; // 表单数据
	// 新增：接收父组件处理好的MQTT数据
	mqttData?: Array<{
		rfid: string;
		id: number;
		number: number;
		name: string;
		code: string;
		spec: string;
		batch: string;
		manufacturer: string;
		unit: string;
		brand: string;
		cabinetID: number;
		cabinet: { name: string };
	}>;
}>();

// 解构props以便在模板中使用
const { visible, rowData } = toRefs(props);

// 定义emit事件
// 注意：每个事件都需要明确声明其参数类型
const emit = defineEmits<{
	(e: "update:visible", value: boolean): void;
	(e: "submit", payload: FormData): void;
	(e: "cancel"): void;
	// 修复：为 confirm 事件添加参数类型，接收退库单数据
	(e: "confirm", data: ManagementOutbound.HasOrderReturnParams): void;
	(e: "refresh"): void; // 新增刷新事件
}>();

// 初始化表格数据
const formData = ref<FormData>({
	items: []
});

// 选中的退库项目
const selectedItems = ref<any[]>([]);

// 生成退库单号
const generateOrderNo = () => {
	const now = new Date();
	const timestamp = now.getTime();
	return `RET${timestamp}`;
};

/**
 * 数据比对函数：比较子组件表格数据与父组件表单数据
 * 该函数用于验证MQTT扫描到的耗材数据是否与退库单中的数据一致
 * 检查项包括：耗材子编码、退库数量、货柜信息是否一致，以及是否有缺失或多余的耗材
 * @returns 包含错误信息和分析结果的对象
 */
const compareData = () => {
	const errors: string[] = [];
	const analysisResult = {
		quantityErrors: [] as string[],
		codeErrors: [] as string[],
		cabinetErrors: [] as string[],
		missingItems: [] as string[]
	};
	
	// 获取父组件的表单数据
	const parentItems = rowData.value?.items || [];
	
	// 检查数量是否一致
	if (formData.value.items.length !== parentItems.length) {
		errors.push(`数据数量不一致：对话框中有${formData.value.items.length}条记录，父组件中有${parentItems.length}条记录`);
	}
	
	// 遍历子组件表格中的每一项，与父组件数据进行比对
	formData.value.items.forEach((childItem, index) => {
		// 在父组件数据中查找对应的耗材（优先通过RFID匹配，其次通过编码）
		const parentItem = parentItems.find((item: any) => 
			item.rfid === childItem.rfid
		) || parentItems.find((item: any) => 
			item.code === childItem.code
		);
		
		if (!parentItem) {
			const errorMsg = `第${index + 1}行：耗材"${childItem.name}"(编码:${childItem.code})在退库单中不存在`;
			errors.push(errorMsg);
			analysisResult.missingItems.push(errorMsg);
			return;
		}
		
		// 比对退库货柜
		if (childItem.cabinet?.name !== parentItem.cabinet?.name) {
			const errorMsg = `第${index + 1}行：退库货柜不一致，期望"${parentItem.cabinet?.name}"，实际"${childItem.cabinet?.name}"`;
			errors.push(errorMsg);
			analysisResult.cabinetErrors.push(errorMsg);
		}
		
		// 比对耗材子编码
		if (childItem.code !== parentItem.code) {
			const errorMsg = `第${index + 1}行：耗材子编码不一致，期望"${parentItem.code}"，实际"${childItem.code}"`;
			errors.push(errorMsg);
			analysisResult.codeErrors.push(errorMsg);
		}
		
		// 比对退库数量
		if (childItem.number !== parentItem.number) {
			const errorMsg = `第${index + 1}行：退库数量不一致，期望${parentItem.number}，实际${childItem.number}`;
			errors.push(errorMsg);
			analysisResult.quantityErrors.push(errorMsg);
		}
	});
	
	// 检查父组件中是否有子组件中没有的项目
	parentItems.forEach((parentItem: any, index: number) => {
		const childItem = formData.value.items.find(item => 
			item.rfid === parentItem.rfid || item.code === parentItem.code
		);
		
		if (!childItem) {
			const errorMsg = `退库单第${index + 1}行：耗材"${parentItem.name}"(编码:${parentItem.code})未被扫描到`;
			errors.push(errorMsg);
			analysisResult.missingItems.push(errorMsg);
		}
	});
	
	return {
		isValid: errors.length === 0,
		errors,
		analysisResult
	};
};

// 表格列定义
const columns = [
	{ title: '耗材名称', key: 'name', width: 120 },
	{ title: '子编码', key: 'code', width: 100 },
	{ title: '规格型号', key: 'spec', width: 120 },
	{ title: '批号', key: 'batch', width: 100 },
	{ title: '品牌', key: 'brand', width: 100 },
	{ title: '生产厂家', key: 'manufacturer', width: 120 },
	{ title: '货柜名称', key: 'cabinet.name', width: 100 },
	{ title: '退库数量', key: 'number', width: 80 },
	{ title: '唯一码', key: 'rfid', width: 150 },
	{
		title: '操作',
		key: 'actions',
		width: 80,
		render: (row: any) => {
			return h(
				NButton,
				{
					size: 'small',
					type: 'error',
					onClick: () => handleApplyStock(row)
				},
				{ default: () => '移除' }
			);
		}
	}
];

// 移除行数据
const handleApplyStock = (row: any) => {
	const index = formData.value.items.findIndex(item => item.rfid === row.rfid);
	if (index !== -1) {
		formData.value.items.splice(index, 1);
		message.success('已移除该耗材');
	}
};

// 取消操作
const handleCancel = () => {
	emit('update:visible', false);
	emit('cancel');
};

// 确认退库操作
const handleConfirmReturn = async () => {
	try {
		// 数据验证
		if (formData.value.items.length === 0) {
			message.error('请先扫描要退库的耗材');
			return;
		}
		
		// 比对数据
		const comparison = compareData();
		if (!comparison.isValid) {
			// 显示详细的错误信息
			const errorMessage = comparison.errors.join('\n');
			message.error(`数据验证失败：\n${errorMessage}`);
			return;
		}
		
		// 构建提交参数
		const submitParams: ManagementOutbound.HasOrderReturnParams = {
			userID: Number(userId.value),
			orderNo: rowData.value.orderNo,
			type: "hasOrder",
			items: formData.value.items.map(item => ({
				id: item.id || 0,
				rfid: item.rfid,
				number: item.number,
				cabinetID: item.cabinetID || 0
			}))
		};
		
		console.log('提交退库参数:', submitParams);
		
		// 调用API提交退库单
		const response = await submitHasOrderReturnApi(submitParams);
		if (response && response.data) {
			message.success('退库单提交成功');
			
			// 清空表格数据
			formData.value.items = [];
			
			// 关闭对话框
			emit('update:visible', false);
			
			// 通知父组件刷新数据
			emit('refresh');
			
			// 发送确认事件
			emit('confirm', submitParams);
		} else {
			message.error('退库单提交失败，请重试');
		}
	} catch (error) {
		console.error('退库单提交失败:', error);
		message.error('退库单提交失败，请检查网络连接');
	}
};

// 组件挂载时不再处理MQTT消息，改为监听props.mqttData
onMounted(() => {
  console.log('有单退库对话框组件已挂载');
  // 注释：MQTT监听已移至父组件，子组件不再自行处理MQTT消息
});

// 组件卸载时清理
onUnmounted(() => {
  console.log('对话框组件已卸载，清理资源');
  // 注释：MQTT取消订阅已移至父组件，子组件不再自行处理MQTT消息
});

// 监听props变化，当对话框打开时清空表格数据
watch(visible,
	(isVisible) => {
		if (isVisible) {
			// 对话框打开时，清空表格数据，等待父组件传递MQTT数据
			formData.value.items = [];
			console.log('对话框打开，等待父组件传递MQTT数据');
			
		} else {
			// 对话框关闭时，清空数据
			formData.value.items = [];
			console.log('对话框关闭，清空数据');
		}
	}
);

// 监听父组件传递的MQTT数据
watch(() => props.mqttData, (newMqttData) => {
	if (newMqttData && newMqttData.length > 0 && visible.value) {
		// 过滤掉已经存在的耗材，避免重复添加
		const filteredData = newMqttData.filter(newItem => 
			!formData.value.items.some(existingItem => existingItem.rfid === newItem.rfid)
		);
		
		if (filteredData.length > 0) {
			// 将新的耗材数据添加到表格中
			formData.value.items.push(...filteredData);
			console.log('从父组件接收到新的MQTT数据:', filteredData.length, '条记录');
		}
	}
}, { deep: true });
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