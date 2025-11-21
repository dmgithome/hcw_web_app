<template>
  <n-modal :show="visible" preset="card" closable style="width: fit-content" @update:show="handleCancel">
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold" style="font-size: 20px">新增货柜</h2>
      </div>
    </template>
    <n-card>
      <div class="grid grid-cols-2 gap-4">
        <div class="flex items-center">
          <label for="name" class="mr-4">货柜名称:</label>
          <n-input id="name" v-model:value="formData.name" style="width: 220px" />
        </div>
        <div class="flex items-center">
          <label for="type" class="mr-4">货柜类型:</label>
          <n-select id="type" v-model:value="formData.type" :options="cabinetOptions" style="width: 220px" />
        </div>
        <div class="flex items-center">
          <label for="ipAddress" class="mr-8">IP地址:</label>
          <n-input id="ipAddress" v-model:value="formData.ipAddress" style="width: 220px" />
        </div>
        <div class="flex items-center">
          <label for="macAddress" class="mr-4">MAC地址/ReaderID:</label>
          <n-input id="macAddress" v-model:value="formData.macAddress" style="width: 220px" />
        </div>
        <div class="flex items-center">
          <label for="status" class="mr-4">状态:</label>
          <n-select id="status" v-model:value="formData.status" :options="statusOptions" style="width: 220px" />
        </div>
      </div>
    </n-card>
    <div class="flex justify-end mt-4">
      <n-button :disabled="isSubmitting" @click="handleCancel">取消</n-button>
      <n-button type="primary" :loading="isSubmitting" style="margin-left: 10px" @click="handleSubmit">确定</n-button>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useMessage } from 'naive-ui';
import { batchAddCabinetInfoAPI } from '@/service/api/cabinet';

const props = defineProps<{
  visible: boolean;
  cabinetGroupId: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'refresh'): void;
}>();

interface FormData {
  name: string;
  type: 'main' | 'secondary';
  ipAddress: string;
  macAddress: string;
  status: 'online' | 'offline';
}

const formData = ref<FormData>({
  name: '',
  type: 'secondary',
  ipAddress: '',
  macAddress: '',
  status: 'offline'
});

const isSubmitting = ref(false);
const message = useMessage();

const cabinetOptions = ref([
  { label: '主柜', value: 'main' },
  { label: '副柜', value: 'secondary' }
]);
const statusOptions = ref([
  { label: '在线', value: 'online' },
  { label: '离线', value: 'offline' }
]);

const handleCancel = () => {
  emit('update:visible', false);
};

function isValidIP(ip: string) {
  // 简单 IPv4 校验
  return /^(25[0-5]|2[0-4]\d|[0-1]?\d?\d)(\.(25[0-5]|2[0-4]\d|[0-1]?\d?\d)){3}$/.test(ip);
}

const resetForm = () => {
  formData.value = {
    name: '',
    type: 'secondary',
    ipAddress: '',
    macAddress: '',
    status: 'offline'
  };
};

const handleSubmit = async () => {
  try {
    if (!props.cabinetGroupId) {
      message.error('缺少货柜组ID，无法新增');
      return;
    }
    const { name, ipAddress, macAddress } = formData.value;
    if (!name || !ipAddress || !macAddress) {
      message.error('请补全必填项');
      return;
    }
    if (!isValidIP(ipAddress)) {
      message.error('IP地址格式不正确');
      return;
    }
    // 去掉 MAC/ReaderID 的格式校验：兼容如 892aaf72f33a6692 这类设备 ReaderID

    isSubmitting.value = true;
    const payload = [
      {
        cabinetGroupID: props.cabinetGroupId,
        name: formData.value.name,
        type: formData.value.type,
        status: formData.value.status,
        ipAddress: formData.value.ipAddress,
        macAddress: formData.value.macAddress
      }
    ];
    const { error } = await batchAddCabinetInfoAPI(payload as any);
    if (error) return;
    message.success('新增货柜成功');
    emit('update:visible', false);
    emit('refresh');
    resetForm();
  } catch (e) {
    console.error('[AddCabinet] submit failed', e);
    message.error('新增失败');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<style>
.n-modal__close {
  display: block !important;
}
</style>
