<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">编辑货柜</h2>
			</div>
		</template>
		<n-card>
			<div class="grid grid-cols-2 gap-4">
				<div class="flex items-center">
					<label for="name" class="mr-4">货柜名称:</label>
					<n-input v-model:value="formData.name" id="name" style="width: 200px;" />
				</div>
				<div class="flex items-center">
					<label for="type" class="mr-4">货柜类型:</label>
					<n-select 
                        v-model:value="formData.type" 
                        :options="cabinetOptions" 
                        id="type" 
                        style="width: 200px;"
                        disabled
                    />
                </div>
				<div class="flex items-center">
					<label for="ipAddress" class="mr-8">IP地址:</label>
					<n-input v-model:value="formData.ipAddress" id="ipAddress" disabled style="width: 200px;" />
				</div>
				<div class="flex items-center">
					<label for="macAddress" class="mr-4">Mac地址:</label>
					<n-input v-model:value="formData.macAddress" id="macAddress" disabled style="width: 200px;" />
				</div>
			</div>
		</n-card>
		<div class="flex justify-end mt-4">
			<n-button @click="handleCancel">返回</n-button>
			<n-button type="primary" style="margin-left: 10px" @click="handleSubmit">确定</n-button>
		</div>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useMessage } from 'naive-ui'
import { updateCabinetInfoByID } from "@/service/api/deptcabinetgroup";

interface FormData {
    id: number | null;
    name: string;
    type: string;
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
    id: null,
    name: '',
    type: '',
    ipAddress: '',
    macAddress: ''
});

const message = useMessage();
const isSubmitting = ref(false);

// 货柜类型选项
const cabinetOptions = ref([
    { label: "主柜", value: "main" },
    { label: "副柜", value: "secondary" },
]);

const resetForm = () => {
    formData.value = {
        id: null,
        name: '',
        type: '',
        ipAddress: '',
        macAddress: ''
    };
};

watch(
    () => props.rowData,
    (newVal) => {
        if (newVal) {
            formData.value = {
                id: newVal.id ,
                name: newVal.name || '',
                type: newVal.type || '',
                ipAddress: newVal.ipAddress || '',
                macAddress: newVal.macAddress || ''
            };
        }
    },
    { immediate: true }
);

const handleCancel = () => {
    emit("update:visible", false);
    emit("cancel");
    // 移除 resetForm() 调用，保留表单数据
};

// 修改 watch 监听逻辑
watch(
    () => props.visible,
    (newVal) => {
        if (newVal && props.rowData) {
            formData.value = {
                id: props.rowData.id,
                name: props.rowData.name || '',
                type: props.rowData.type || '',
                ipAddress: props.rowData.ipAddress || '',
                macAddress: props.rowData.macAddress || ''
            };
        }
    }
);

const handleSubmit = async () => {
    try {
        isSubmitting.value = true;
        console.log("---",formData.value);
        let {ipAddress,macAddress,...params} = formData.value;
     let {error} =  await updateCabinetInfoByID(params);

        if(error){
            return;
        }
        
        message.success('货柜信息更新成功');
        emit('submit', formData.value);
        emit('update:visible', false);

        resetForm();
    } catch (error) {
        console.error('更新货柜信息失败:', error);
        message.error('货柜信息更新失败');
    } finally {
        isSubmitting.value = false;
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

