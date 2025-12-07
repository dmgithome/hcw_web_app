<template>
  <div class="p-4">
    <div class="mb-4 flex items-center" style="font-size: 22px">
      <n-icon>
        <Settings />
      </n-icon>
      NFC 设置
    </div>

    <n-card title="NFC 格式转换" size="small" class="mb-4">
      <n-space vertical>
        <div class="flex items-center gap-3">
          <n-switch v-model:value="nfcFormatTransform" />
          <span>nfc格式转换（开启后按规则转换 Value → 十进制卡号）</span>
        </div>
        <n-alert type="info" :show-icon="true">
          转换说明：从 Value 的第7位字符开始截取8个字符作为16进制，转换为十进制。 示例：020910AC9B78045203 → 取 AC9B7804
          → 2895869956
        </n-alert>
        <div class="flex items-center gap-3">
          <n-switch v-model:value="nfcFormatTransformStrict" />
          <span>转换失败强约束（开启后，转换失败将提示并拒绝注册/登录）</span>
        </div>
      </n-space>
    </n-card>

    <!-- 保存按钮移至底部右侧 -->
    <div class="pt-6 flex justify-end">
      <n-button type="primary" class="w-[120px]" :loading="saving" @click="save">保存</n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useMessage, NButton, NSwitch, NCard, NAlert, NSpace, NIcon } from 'naive-ui';
import { Settings } from '@vicons/ionicons5';
import { useSystemStore } from '@/store';
import { updateSystemSettingList } from '@/service/api/system';

const systemStore = useSystemStore();
const message = useMessage();
const saving = ref(false);

// 默认开启：仅当显式为 false 时关闭
const nfcFormatTransform = ref<boolean>(systemStore.systemSettings?.nfcFormatTransform !== false);
// 默认严格模式开启：当后端未返回该字段时，视为 true
const nfcFormatTransformStrict = ref<boolean>(systemStore.systemSettings?.nfcFormatTransformStrict !== false);

async function save() {
  try {
    if (!systemStore.systemSettings) {
      message.error('系统设置未加载');
      return;
    }
    saving.value = true;
    const next = {
      ...systemStore.systemSettings,
      nfcFormatTransform: nfcFormatTransform.value,
      nfcFormatTransformStrict: nfcFormatTransformStrict.value
    } as any;
    const { data, error } = await updateSystemSettingList(next as any);
    if (error) {
      message.error(`保存失败：${error}`);
      return;
    }
    systemStore.systemSettings = next;
    localStorage.setItem('systemSettings', JSON.stringify(next));
    message.success('已保存');
  } catch (e: any) {
    message.error(`保存失败：${e?.message || e}`);
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped></style>
