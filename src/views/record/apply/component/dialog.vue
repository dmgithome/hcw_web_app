<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">申领详情</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>
			<div class="grid grid-cols-2 gap-4">
				<div>
					<strong>申领人:</strong> {{ formData.user }}
				</div>
				<div>
					<strong>申领单号:</strong> {{ formData.applicationNumber }}
				</div>
				<div>
					<strong>申领类型:</strong> {{ formData.type }}
				</div>
				<div>
					<strong>申领结果:</strong> {{ formData.applicationResults}}
				</div>
				<div>
					<strong>申领时间:</strong> {{ formData.listTime}}
				</div>
			</div>
			<n-data-table :columns="columns" :data="formData.items" style="margin-top: 20px;" />
			<!-- 删除取消和提交按钮 -->
		</n-card>
		<!-- 添加返回和重新申领按钮 -->
		<div class="flex justify-end mt-4">
			<n-button @click="handleCancel">返回</n-button>
			<n-button type="primary" style="margin-left: 10px" @click="handleReapply">重新申领</n-button>
		</div>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { NDataTable } from 'naive-ui';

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
}>();

const formData = ref<FormData>({
	user: '',
	applicationNumber: '',
	applicationResults: '',
	type: '',
    listTime: '',
	items: []
});

const columns = [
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
		title: '当时库存量',
		key: 'uniqueCode'
	},
	{
		title: '申领数量',
		key: 'quantity'
	}
];

watch(
	() => props.rowData,
	(newVal) => {
		if (newVal) {
			formData.value = {
				user: newVal.user,
				applicationNumber: newVal.applicationNumber,
				type: newVal.type,
				applicationResults: newVal.applicationResults,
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

// 定义重新申领方法
const handleReapply = () => {
  // 这里可以添加重新申领的逻辑
  console.log('执行重新申领操作');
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
