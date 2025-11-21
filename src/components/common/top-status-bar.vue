<template>
  <div class="hv-top-status flex items-center gap-3">
    <!-- App 侧 MQTT -->
    <div class="flex items-center gap-1">
      <n-badge :type="appOk ? 'success' : 'error'" dot />
      <span class="label">App MQTT</span>
    </div>

    <!-- 设备三子项（驱动MQTT/MCNFC/芯联） -->
    <div class="flex items-center gap-2">
      <div class="flex items-center gap-1">
        <n-badge :type="devOk?.mqtt ? 'success' : 'error'" dot />
        <span class="label">设备MQTT</span>
      </div>
      <div class="flex items-center gap-1">
        <n-badge :type="devOk?.mcnfc ? 'success' : 'error'" dot />
        <span class="label">MCNFC</span>
      </div>
      <div class="flex items-center gap-1">
        <n-badge :type="devOk?.xinlian ? 'success' : 'error'" dot />
        <span class="label">芯联</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { NBadge } from 'naive-ui';
import { useMqttStore } from '@/store';
import { useDeviceStore } from '@/store/modules/cabinet';

const mqtt = useMqttStore();
const deviceStore = useDeviceStore();

const appOk = computed(() => mqtt.isConnected);

// 当前仅一个设备：取最近上报的状态项
const latestDevice = computed(() => {
  const list = deviceStore.listDeviceDriverStatus?.() ?? [];
  return list.length ? list[0] : undefined;
});

const devOk = computed(() => {
  const d = latestDevice.value as any;
  return {
    mqtt: Boolean(d?.mqtt?.connected),
    mcnfc: Boolean(d?.mcnfc?.connected) && (d?.mcnfc?.activated ?? true),
    xinlian: Boolean(d?.xinlian?.connected) && (d?.xinlian?.activated ?? true)
  };
});
</script>

<style scoped>
.hv-top-status .label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
}
</style>
