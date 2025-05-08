<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">编辑货柜</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>
			<div class="grid grid-cols-2 gap-4">
				<div class="flex items-center">
					<label for="cabinetName" class="mr-4">货柜名称:</label>
					<n-input v-model="formData.cabinetName" id="cabinetName" style="width: 200px;" />
				</div>
				<div class="flex items-center">
					<label for="cabinetType" class="mr-4">货柜类型:</label>
					<n-select v-model="formData.cabinetType" :options="cabinetOptions" id="cabinetType" style="width: 200px;">
			
					</n-select>
				</div>
				<div class="flex items-center">
					<label for="ipAddress" class="mr-8">IP地址:</label>
					<n-input v-model="formData.ipAddress" id="ipAddress" disabled style="width: 200px;" />
				</div>
				<div class="flex items-center">
					<label for="macAddress" class="mr-4">Mac地址:</label>
					<n-input v-model="formData.macAddress" id="macAddress" disabled style="width: 200px;" />
				</div>
			</div>
		</n-card>
		<!-- 添加返回和重新申领按钮 -->
		<div class="flex justify-end mt-4">
			<n-button @click="handleCancel">返回</n-button>
			<n-button type="primary" style="margin-left: 10px" @click="handleReapply">重新申领</n-button>
		</div>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch ,defineComponent} from "vue";
import { useMessage } from 'naive-ui'
import { NInput, NSelect } from 'naive-ui';


interface FormData {
	cabinetName: string;
	cabinetType: string;
	ipAddress: string;
	macAddress: string;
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
	cabinetName: '',
	cabinetType: '',
	ipAddress: '',
	macAddress: ''
});

watch(
    () => props.rowData,
    (newVal) => {
        console.log('接收到的新数据:', newVal); // 添加打印语句 
        if (newVal) {
            formData.value = {
                cabinetName: newVal.cabinetName || '',
                cabinetType: newVal.cabinetType || '',
                ipAddress: newVal.ipAddress || '',
                macAddress: newVal.macAddress || ''
            };
        }
    },
);

// 取用人选项
const cabinetOptions = ref([
  { label: "主柜", value: "main" },
  { label: "副柜", value: "auxiliary" },
  // 可根据实际情况添加更多选项
]);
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

