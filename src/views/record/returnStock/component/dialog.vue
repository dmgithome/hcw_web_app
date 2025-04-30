<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">退库详情</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>
			<div class="grid grid-cols-2 gap-4">
				<div>
					<strong>退库人:</strong> {{ formData.user }}
				</div>
				<div>
					<strong>退库单号:</strong> {{ formData.returnStockNumber }}
				</div>
				<div>
					<strong>退库类型:</strong> {{ formData.type }}
				</div>
				<div>
					<strong>退库原因:</strong> {{ formData.returnReason }}
				</div>
			</div>
			<div class="grid grid-cols-1 gap-4 mt-4">
				<div>
					<strong>退库时间:</strong> {{ formData.listTime}}
				</div>
			</div>
			<n-data-table :columns="columns" :data="formData.items" style="margin-top: 20px;" />
			<!-- 删除取消和提交按钮 -->
		</n-card>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { NDataTable } from 'naive-ui';

interface FormData {
	user: string;
	type: string;
	returnReason: string;
	returnStockNumber: string;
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
}>();

const formData = ref<FormData>({
	user: '',
	returnStockNumber: '',
	returnReason: '',
	type: '',
    listTime: '',
	items: []
});

const columns = [
	{
		title: '退库货柜',
		key: 'cabinet'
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
		key: 'uniqueCode'
	},
	{
		title: '批号',
		key: 'batchNumber'
	},
	{
		title: '退库数量',
		key: 'quantity'
	}
];

watch(
	() => props.rowData,
	(newVal) => {
		if (newVal) {
			formData.value = {
				user: newVal.user,
				returnStockNumber: newVal.returnStockNumber,
				returnReason: newVal.returnReason,
				type: newVal.type,
                listTime: newVal.listTime,
				items: newVal.items || []
			};
		}
	},
);

const handleCancel = () => {
	emit("update:visible", false);
	emit("cancel");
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
