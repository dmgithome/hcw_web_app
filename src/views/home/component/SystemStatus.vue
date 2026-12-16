<template>
  <n-card title="系统状态" size="small" :bordered="true" class="system-status-card">
    <div class="mb-2">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <n-badge :type="mqttConnected ? 'success' : 'error'" dot />
          <span>App MQTT：{{ mqttConnected ? '已连接' : '未连接' }}</span>
        </div>
        <n-tooltip placement="left">
          <template #trigger>
            <n-icon size="16"><InformationCircleOutline /></n-icon>
          </template>
          <div>
            {{ endpoint }}
          </div>
        </n-tooltip>
      </div>
    </div>

    <div v-if="health.message" role="status" class="text-red-600 text-xs">{{ health.message }}</div>
    <n-scrollbar style="max-height: 260px">
      <n-empty v-if="!single" description="暂无设备状态" size="small" />
      <n-list v-else size="small" :bordered="false">
        <n-list-item :key="single.mac">
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <span class="font-mono text-xs">{{ single.mac }}</span>
              <span class="text-xs text-gray-400">{{ formatAgo(single.wall) }}</span>
            </div>
            <div class="flex gap-3 text-xs">
              <span>
                <n-badge :type="health.mqtt ? 'success' : 'error'" dot />
                MQTT
              </span>
              <span>
                <n-badge :type="health.mcnfc ? 'success' : 'error'" dot />
                MCNFC
                <span v-if="single.mcnfc && single.mcnfc.activated === false" class="text-yellow-500">(未激活)</span>
              </span>
              <span>
                <n-badge :type="health.xinlian ? 'success' : 'error'" dot />
                芯联
                <span v-if="single.xinlian && single.xinlian.activated === false" class="text-yellow-500">
                  (未激活)
                </span>
              </span>
            </div>
          </div>
        </n-list-item>
      </n-list>
    </n-scrollbar>
  </n-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDriverHeartbeatStore } from '@/store/modules/driver-heartbeat';
import { NBadge, NCard, NEmpty, NIcon, NList, NListItem, NScrollbar, NTooltip } from 'naive-ui';
import { InformationCircleOutline } from '@vicons/ionicons5';
import { useMqttStore, useSystemStore } from '@/store';
import { useDeviceStore } from '@/store/modules/cabinet';

const mqttStore = useMqttStore();
const systemStore = useSystemStore();
const deviceStore = useDeviceStore();

const mqttConnected = computed(() => mqttStore.isConnected);
const endpoint = computed(() => {
  const cfg = systemStore.getMqttConfig;
  if (!cfg) return '';
  const scheme = cfg.useTLS ? 'wss' : 'ws';
  return `${scheme}://${cfg.host}:${cfg.port ?? 1883}${cfg.path ?? '/mqtt'}`;
});

const heartbeats = useDriverHeartbeatStore();
const health = computed(() => heartbeats.view(deviceStore.getMainCabinet.macAddress));
const single = computed(() => health.value.last);

function formatAgo(ts?: number) {
  if (!ts) return '-';
  const d = heartbeats.wall - ts;
  if (d < 1000) return '刚刚';
  const sec = Math.floor(d / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  return `${hr}h${min % 60}m`;
}
</script>

<style scoped>
.system-status-card {
  position: fixed;
  right: 16px;
  top: 96px;
  width: 320px;
  z-index: 40;
}
</style>
