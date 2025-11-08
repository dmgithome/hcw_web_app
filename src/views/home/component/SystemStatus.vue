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

    <n-space class="mb-2" align="center">
      <n-input v-model:value="keyword" placeholder="搜索MAC/别名" size="small" style="width: 160px" />
      <n-checkbox v-model:checked="onlyAbnormal" size="small">仅异常</n-checkbox>
    </n-space>

    <n-scrollbar style="max-height: 300px">
      <n-empty v-if="filteredList.length === 0" description="暂无设备状态" size="small" />
      <n-list v-else size="small" :bordered="false">
        <n-list-item v-for="item in filteredList" :key="item.mac">
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <span class="font-mono text-xs">{{ item.mac }}</span>
              <span class="text-xs text-gray-400">{{ formatAgo(item.lastSeen) }}</span>
            </div>
            <div class="flex gap-3 text-xs">
              <span>
                <n-badge :type="item.mqtt?.connected ? 'success' : 'error'" dot />
                MQTT
              </span>
              <span>
                <n-badge :type="item.mcnfc?.connected ? 'success' : 'error'" dot />
                MCNFC
                <span v-if="item.mcnfc && item.mcnfc.activated === false" class="text-yellow-500">(未激活)</span>
              </span>
              <span>
                <n-badge :type="item.xinlian?.connected ? 'success' : 'error'" dot />
                芯联
                <span v-if="item.xinlian && item.xinlian.activated === false" class="text-yellow-500">(未激活)</span>
              </span>
            </div>
          </div>
        </n-list-item>
      </n-list>
    </n-scrollbar>
  </n-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  NBadge,
  NCard,
  NEmpty,
  NIcon,
  NInput,
  NList,
  NListItem,
  NSpace,
  NScrollbar,
  NTooltip,
  NCheckbox
} from 'naive-ui';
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

const keyword = ref('');
const onlyAbnormal = ref(false);

const deviceList = computed(() => deviceStore.listDeviceDriverStatus());

function isAbnormal(item: any) {
  const ok = (b: unknown) => b === true;
  const allOk = ok(item?.mqtt?.connected) && ok(item?.mcnfc?.connected) && ok(item?.xinlian?.connected);
  return !allOk;
}

const filteredList = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  let list = deviceList.value as any[];
  if (kw)
    list = list.filter(i =>
      String(i.mac || '')
        .toLowerCase()
        .includes(kw)
    );
  if (onlyAbnormal.value) list = list.filter(isAbnormal);
  return list;
});

function formatAgo(ts?: number) {
  if (!ts) return '-';
  const d = Date.now() - ts;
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
