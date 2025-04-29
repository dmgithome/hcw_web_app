<template>
    <n-modal :show="visible">
        <n-card style="width: 600px" title="越权取用处理">
            <n-form :model="formData" label-placement="left" :label-width="100">
                <n-form-item label="唯一码">
                    <n-input v-model:value="formData.uniqueCode" disabled />
                </n-form-item>
                <n-form-item label="耗材名称">
                    <n-input v-model:value="formData.name" disabled />
                </n-form-item>
                <n-form-item label="耗材子编码">
                    <n-input v-model:value="formData.subCode" disabled />
                </n-form-item>
                <n-form-item label="规格型号">
                    <n-input v-model:value="formData.spec" disabled />
                </n-form-item>
                <n-form-item label="处理方式">
                    <n-select v-model:value="formData.handleType" :options="handleOptions" placeholder="请选择处理方式" />
                </n-form-item>
                <div class="flex justify-end gap-4">
                    <n-button @click="handleCancel">取消</n-button>
                    <n-button type="primary" @click="handleSubmit">提交</n-button>
                </div>
            </n-form>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

interface FormData {
    uniqueCode: string;
    name: string;
    subCode: string;
    spec: string;
    handleType: string | null;
}

const props = defineProps<{
  visible: boolean;
  rowData: Record<string, any>;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'submit', payload: FormData): void
  (e: 'cancel'): void
}>();

const formData = ref<{ uniqueCode: string, name: string, subCode: string, spec: string, handleType: null | string }>({
    uniqueCode: '',
    name: '',
    subCode: '',
    spec: '',
    handleType: null
});

const handleOptions = [
    { label: '协商退回', value: "1" },
    { label: '本次允许', value: "2" }
];

watch(() => props.rowData, (newVal) => {
    if (newVal) {
        formData.value = {
            uniqueCode: newVal.uniqueCode,
            name: newVal.name,
            subCode: newVal.code,
            spec: newVal.spec,
            handleType: null
        }
    }
});

const handleCancel = () => {
    emit('update:visible', false);
    emit('cancel');
};

const handleSubmit = () => {
    emit('submit', formData.value);
    handleCancel();
};
</script>