<template>
  <n-modal :show="visible" @update:show="val => emit('update:visible', val)">
    <n-card
      style="width: 560px"
      :title="rows.length > 1 ? `批量处理通道门未取用记录（${rows.length} 条）` : '处理通道门未取用记录'"
      :header-style="{ fontSize: '18px' }"
    >
      <n-form label-placement="left" :label-width="92">
        <template v-if="rows.length === 1">
          <n-form-item label="唯一码">
            <n-input :value="rows[0].rfid" disabled />
          </n-form-item>
          <n-form-item label="耗材名称">
            <n-input :value="rows[0].name || '-'" disabled />
          </n-form-item>
          <n-form-item label="规格 / 编码">
            <n-input :value="`${rows[0].spec || '-'} / ${rows[0].code || '-'}`" disabled />
          </n-form-item>
          <n-form-item label="检测时间">
            <n-input :value="`${rows[0].detectedAt}（${rows[0].deviceId}）`" disabled />
          </n-form-item>
        </template>
        <template v-else>
          <n-form-item label="待处理条数">
            <span>共 {{ rows.length }} 条未处理记录</span>
          </n-form-item>
        </template>

        <n-form-item label="处理方式" required>
          <n-select v-model:value="handlingMethod" :options="GATE_HANDLING_OPTIONS" placeholder="请选择处理方式" />
        </n-form-item>
        <n-form-item label="处理备注">
          <n-input
            v-model:value="handleRemark"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-count
            placeholder="可选，填写核实情况或处理说明"
          />
        </n-form-item>
        <div class="flex justify-end gap-3">
          <n-button :disabled="submitting" @click="onCancel">取消</n-button>
          <n-button type="primary" :loading="submitting" @click="onSubmit">提交</n-button>
        </div>
      </n-form>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  GATE_HANDLING_OPTIONS,
  handleGateUnclaimedRecords,
  type GateHandlingMethod,
  type GateUnclaimedRecord
} from '@/service/api/gate-unclaimed';

const props = defineProps<{
  visible: boolean;
  rows: GateUnclaimedRecord[];
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'done'): void;
}>();

const handlingMethod = ref<GateHandlingMethod | null>('processed');
const handleRemark = ref('');
const submitting = ref(false);

watch(
  () => props.visible,
  open => {
    if (open) {
      handlingMethod.value = 'processed';
      handleRemark.value = '';
    }
  }
);

const onCancel = () => {
  emit('update:visible', false);
};

const onSubmit = async () => {
  if (!handlingMethod.value) {
    window.$message?.error('请选择处理方式');
    return;
  }
  if (props.rows.length === 0) {
    window.$message?.error('没有可处理的记录');
    return;
  }
  submitting.value = true;
  try {
    const res = await handleGateUnclaimedRecords({
      ids: props.rows.map(r => r.id),
      handlingMethod: handlingMethod.value,
      handleRemark: handleRemark.value.trim()
    });
    window.$message?.success(`处理成功（${res.updated} 条）`);
    emit('update:visible', false);
    emit('done');
  } catch (err) {
    window.$message?.error(err instanceof Error ? err.message : '处理失败');
  } finally {
    submitting.value = false;
  }
};
</script>
