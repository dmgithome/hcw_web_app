<template>
  <n-modal :show="visible">
    <n-card style="width: 600px" title="越权取用处理" :header-style="{ fontSize: '20px' }">
      <n-form :model="formData" label-placement="left" :label-width="100">
        <n-form-item label="唯一码">
          <n-input v-model:value="rowData.rfid" disabled />
        </n-form-item>
        <n-form-item label="耗材名称">
          <n-input v-model:value="rowData.name" disabled />
        </n-form-item>
        <n-form-item label="耗材子编码">
          <n-input v-model:value="rowData.code" disabled />
        </n-form-item>
        <n-form-item label="规格型号">
          <n-input v-model:value="rowData.spec" disabled />
        </n-form-item>
        <n-form-item label="处理方式">
          <n-select v-model:value="formData.handlingMethod" :options="handleOptions" placeholder="请选择处理方式" />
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
  id: number;
  uniqueCode: string;
  name: string;
  subCode: string;
  spec: string;
  handlingMethod: string | null;
}

const props = defineProps<{
  visible: boolean;
  rowData: Record<string, any>;
}>();

// 修改表单数据类型定义
interface SubmitPayload {
  id: number;
  handlingMethod: string;
}

// 更新emit类型定义
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: SubmitPayload): void; // 使用新定义的类型
  (e: 'cancel'): void;
}>();

const formData = ref<{
  id: number;
  uniqueCode: string;
  name: string;
  subCode: string;
  spec: string;
  handlingMethod: null | string;
}>({
  id: 0,
  uniqueCode: '',
  name: '',
  subCode: '',
  spec: '',
  handlingMethod: null
});

const handleOptions = [
  { label: '协商退回', value: 'negotiateReturn' },
  { label: '本次允许', value: 'thisTimeAllowed' }
];

watch(
  () => props.rowData,
  newVal => {
    if (newVal) {
      formData.value = {
        id: newVal.id,
        uniqueCode: newVal.uniqueCode,
        name: newVal.name,
        subCode: newVal.code,
        spec: newVal.spec,
        handlingMethod: null
      };
    }
  }
);

const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};

// 修改提交方法
const handleSubmit = () => {
  if (!formData.value.handlingMethod) {
    window.$message?.error('请选择处理方式');
    return;
  }
  emit('submit', {
    id: props.rowData.id, // 添加行ID
    handlingMethod: formData.value.handlingMethod
  });
  handleCancel();
};
</script>
