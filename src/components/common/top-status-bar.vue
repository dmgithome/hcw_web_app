<template>
  <div class="hv-top-status flex items-center gap-3">
    <!-- App 侧 MQTT -->
    <div class="flex items-center gap-1">
      <n-badge :type="appOk ? 'success' : 'error'" dot />
      <span class="label">App MQTT</span>
    </div>

    <span v-if="devOk.message" role="status" class="driver-warning">{{ devOk.message }}</span>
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
import { useDriverHeartbeatStore } from '@/store/modules/driver-heartbeat';
import { useDeviceStore } from '@/store/modules/cabinet';

const mqtt = useMqttStore();
const deviceStore = useDeviceStore();

const appOk = computed(() => mqtt.isConnected);

const heartbeats = useDriverHeartbeatStore();
const devOk = computed(() => heartbeats.view(deviceStore.getMainCabinet.macAddress));
</script>

<style scoped>
.driver-warning {
  color: #fff;
  background: #90351b;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
}
.hv-top-status .label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
}
</style>
