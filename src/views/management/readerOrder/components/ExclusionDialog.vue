<template>
  <n-modal
    :show="visible"
    preset="card"
    title="移除待上架单据"
    style="width: 700px; max-width: 90vw"
    :closable="true"
    :mask-closable="false"
    @update:show="handleClose"
  >
    <n-form ref="formRef" :model="formData" :rules="rules" label-placement="left" label-width="100">
      <n-form-item label="移除维度" path="exclusionType">
        <n-radio-group v-model:value="formData.exclusionType" @update:value="handleTypeChange">
          <n-space>
            <n-radio value="order">整单移除</n-radio>
            <n-radio value="code">按耗材子码</n-radio>
            <n-radio value="rfid">按唯一码</n-radio>
          </n-space>
        </n-radio-group>
      </n-form-item>

      <n-form-item label="订单号" path="orderNo">
        <n-select
          v-model:value="formData.orderNo"
          :options="orderOptions"
          placeholder="请选择订单"
          filterable
          @update:value="handleOrderChange"
        />
      </n-form-item>

      <!-- 按耗材子码移除 -->
      <n-form-item v-if="formData.exclusionType === 'code'" label="耗材子码" path="codeList">
        <n-transfer
          v-model:value="formData.codeList"
          :options="codeOptions"
          source-title="可选耗材子码"
          target-title="已选耗材子码"
          source-filterable
          target-filterable
          style="height: 300px"
        />
      </n-form-item>

      <!-- 按唯一码移除 -->
      <n-form-item v-if="formData.exclusionType === 'rfid'" label="唯一码" path="rfidList">
        <n-transfer
          v-model:value="formData.rfidList"
          :options="rfidOptions"
          source-title="可选唯一码"
          target-title="已选唯一码"
          source-filterable
          target-filterable
          style="height: 300px"
        />
      </n-form-item>

      <n-form-item label="移除原因" path="reason">
        <n-input
          v-model:value="formData.reason"
          type="textarea"
          placeholder="请输入移除原因（选填）"
          :rows="3"
          maxlength="500"
          show-count
        />
      </n-form-item>
    </n-form>

    <template #footer>
      <n-space justify="space-between" style="width: 100%">
        <n-button type="info" @click="goToExclusionRecords">移除记录</n-button>
        <n-space>
          <n-button @click="handleClose">取消</n-button>
          <n-button type="warning" :loading="submitting" @click="handleSubmit">确认移除</n-button>
        </n-space>
      </n-space>
    </template>
  </n-modal>
</template>

<script lang="ts" setup>
import { ref, computed, watch } from 'vue';
import { useMessage } from 'naive-ui';
import type { FormInst, FormRules } from 'naive-ui';
import { useAuthStore } from '@/store';
import { excludeWarehousingOrderApi } from '@/service/api';
import type { ApiWarehousingOrder } from '@/typings/stock';

interface Props {
  visible: boolean;
  orders: ApiWarehousingOrder.Datum[];
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'success'): void;
  (e: 'goToRecords'): void;
}>();

const authStore = useAuthStore();
const message = useMessage();
const formRef = ref<FormInst | null>(null);
const submitting = ref(false);

// 跳转到移除记录页面（通过首页记录查询）
function goToExclusionRecords() {
  handleClose();
  emit('goToRecords');
}

const formData = ref<{
  exclusionType: WarehousingExclusion.ExclusionType;
  orderNo: string;
  codeList: string[];
  rfidList: string[];
  reason: string;
}>({
  exclusionType: 'order',
  orderNo: '',
  codeList: [],
  rfidList: [],
  reason: ''
});

const rules: FormRules = {
  exclusionType: { required: true, message: '请选择移除维度' },
  orderNo: { required: true, message: '请选择订单' },
  codeList: {
    type: 'array',
    required: true,
    message: '请选择耗材子码',
    validator: (_rule, value) => {
      if (formData.value.exclusionType === 'code' && (!value || value.length === 0)) {
        return new Error('请选择耗材子码');
      }
      return true;
    }
  },
  rfidList: {
    type: 'array',
    required: true,
    message: '请选择唯一码',
    validator: (_rule, value) => {
      if (formData.value.exclusionType === 'rfid' && (!value || value.length === 0)) {
        return new Error('请选择唯一码');
      }
      return true;
    }
  }
};

// 订单选项
const orderOptions = computed(() =>
  props.orders.map(order => ({
    label: `${order.orderNo} (${order.number}件)`,
    value: order.orderNo
  }))
);

// 当前选中的订单
const selectedOrder = computed(() => props.orders.find(o => o.orderNo === formData.value.orderNo));

// 耗材子码选项（去重）
const codeOptions = computed(() => {
  if (!selectedOrder.value) return [];
  const codeSet = new Set<string>();
  selectedOrder.value.children.forEach(child => {
    child.children.forEach(item => {
      if (item.code) codeSet.add(item.code);
    });
  });
  return Array.from(codeSet).map(code => ({
    label: code,
    value: code
  }));
});

// 唯一码选项
const rfidOptions = computed(() => {
  if (!selectedOrder.value) return [];
  const rfidList: { label: string; value: string }[] = [];
  selectedOrder.value.children.forEach(child => {
    child.children.forEach(item => {
      if (item.rfid) {
        rfidList.push({
          label: `${item.rfid} (${item.name})`,
          value: item.rfid
        });
      }
    });
  });
  return rfidList;
});

// 切换移除维度时清空已选
function handleTypeChange() {
  formData.value.codeList = [];
  formData.value.rfidList = [];
}

// 切换订单时清空已选
function handleOrderChange() {
  formData.value.codeList = [];
  formData.value.rfidList = [];
}

function handleClose() {
  emit('update:visible', false);
  resetForm();
}

function resetForm() {
  formData.value = {
    exclusionType: 'order',
    orderNo: '',
    codeList: [],
    rfidList: [],
    reason: ''
  };
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  submitting.value = true;
  try {
    const params: WarehousingExclusion.ExcludeRequest = {
      exclusionType: formData.value.exclusionType,
      orderNo: formData.value.orderNo,
      reason: formData.value.reason || undefined,
      userID: Number(authStore.userInfo.userId)
    };

    if (formData.value.exclusionType === 'code') {
      params.codeList = formData.value.codeList;
    } else if (formData.value.exclusionType === 'rfid') {
      params.rfidList = formData.value.rfidList;
    }

    const { error } = await excludeWarehousingOrderApi(params);
    if (error) {
      message.error(error.msg || '移除失败');
      return;
    }

    message.success('移除成功');
    emit('success');
    handleClose();
  } finally {
    submitting.value = false;
  }
}

// 监听visible变化，打开时重置表单
watch(
  () => props.visible,
  val => {
    if (val) {
      resetForm();
    }
  }
);
</script>
