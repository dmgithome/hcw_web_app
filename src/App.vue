<template>
  <n-config-provider
    :theme="theme.naiveTheme"
    :theme-overrides="theme.naiveThemeOverrides"
    :locale="zhCN"
    :date-locale="dateZhCN"
    class="h-full"
  >
    <naive-provider>
      <router-view />
    </naive-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, onBeforeUnmount } from 'vue';
import { dateZhCN, zhCN, enUS, dateEnUS } from 'naive-ui';
import { fetchSettings } from '@/service';
import {
  subscribeStore,
  useAppStore,
  useThemeStore,
  useVeinStore,
  useMqttStore,
  useAuthStore,
  useDeviceStore,
  useSystemStore
} from '@/store';
import { useGlobalEvents } from '@/composables';
import { settings } from '@/utils';
// import { registerCustomComponent } from '@/views/amis/CustomComponent';
import { setLocale } from '@/locales';
import { getToken } from '@/store/modules/auth/helpers';
import { checkInterval } from './mqtt';

const dateLocale = ref(dateZhCN);
const theme = useThemeStore();
const locale = ref(zhCN);
const deviceStore = useDeviceStore();

// 获取系统存储实例
const systemStore = useSystemStore();
const veinStore = useVeinStore();
const auth = useAuthStore();

subscribeStore();
useGlobalEvents();
// 登录前不做任何后端请求，避免首屏超时与打扰；仅在已登录态下初始化
if (getToken()) {
  deviceStore.fetchDevices();
  systemStore.initSystemSettings();
  systemStore.initBusinessSettings();
}
// 获取设置
// if (getToken()) {
//   fetchSettings().then((res: any) => {
//     // subscribeStore();
//     settings.setStore(useAppStore()).setSettings(res.data);

//     const info = res?.data?.system_theme_setting;
//     // let info = JSON.parse(res?.data?.system_theme_setting)
//     theme.mergeThemeSetting(info);

//     const loc = res?.data?.locale;

//     if (loc === 'en') {
//       locale.value = enUS;
//       dateLocale.value = dateEnUS;
//       setLocale('en');
//     } else {
//       locale.value = zhCN;
//       dateLocale.value = dateZhCN;
//       setLocale('zh-CN');
//     }
//     const data = res?.data?.assets || { js: [], css: [], styles: [], scripts: [] };
//     settings.dynamicAssetsHandler(data);
//   });
// }

// // 注册自定义组件
// registerCustomComponent();

const lastActivityTime = ref(Date.now());
let inactivityTimer: NodeJS.Timeout | null = null;
let backgroundTimer: NodeJS.Timeout | null = null;
let hiddenStartTime = 0;

// 增强的补偿计时方法
const checkBackgroundTime = () => {
  if (document.hidden) {
    const elapsed = Math.floor((Date.now() - hiddenStartTime) / 1000);
    const remaining = (systemStore.systemSettings?.noOperationExitLoginWaitTime || 1800) - elapsed;

    if (remaining <= 0) {
      auth.resetAuthStore();
    } else {
      console.log(`应用在后台已停留 ${elapsed} 秒，剩余 ${remaining} 秒将自动登出`);
    }
  }
};

// 重置活动时间的函数
const resetActivityTimer = () => {
  lastActivityTime.value = Date.now();
  if (inactivityTimer) clearTimeout(inactivityTimer);

  // 更新隐藏状态时间戳
  if (document.hidden) {
    hiddenStartTime = Date.now();
    backgroundTimer = setInterval(checkBackgroundTime, 1000);
  }

  const timeoutSeconds = systemStore.systemSettings?.noOperationExitLoginWaitTime || 1800;
  inactivityTimer = setTimeout(() => {
    auth.resetAuthStore();
  }, timeoutSeconds * 1000);
};

// 可见性变化处理
const handleVisibilityChange = () => {
  if (document.hidden) {
    hiddenStartTime = Date.now();
    backgroundTimer = setInterval(checkBackgroundTime, 1000);
  } else {
    if (backgroundTimer) clearInterval(backgroundTimer);
    // 检查隐藏期间的时间差
    const hiddenDuration = Math.floor((Date.now() - hiddenStartTime) / 1000);
    if (hiddenDuration >= (systemStore.systemSettings?.noOperationExitLoginWaitTime || 1800)) {
      auth.resetAuthStore();
    } else {
      resetActivityTimer();
    }
  }
};

onMounted(async () => {
  // 调用接口
  console.log('开始检测设备状态');
  veinStore.initDevices();
  veinStore.startDetection();
  // 监听用户活动
  window.addEventListener('mousemove', resetActivityTimer);
  window.addEventListener('keydown', resetActivityTimer);
  window.addEventListener('click', resetActivityTimer);

  // 添加移动端触摸事件监听
  window.addEventListener('touchstart', resetActivityTimer, { passive: true });
  window.addEventListener('touchend', resetActivityTimer, { passive: true });

  // 添加页面可见性检测
  document.addEventListener('visibilitychange', resetActivityTimer);

  // 修改可见性检测事件监听
  document.addEventListener('visibilitychange', handleVisibilityChange);

  // 初始化时检测当前可见状态
  if (document.hidden) {
    hiddenStartTime = Date.now();
    backgroundTimer = setInterval(checkBackgroundTime, 1000);
  }

  // 初始化计时器
  resetActivityTimer();
});

// onBeforeUnmount(() => {
//   // 重置设备状态
//   deviceStore.resetDeviceState();
// })

onUnmounted(() => {
  window.removeEventListener('mousemove', resetActivityTimer);
  window.removeEventListener('keydown', resetActivityTimer);
  window.removeEventListener('click', resetActivityTimer);

  if (inactivityTimer) clearTimeout(inactivityTimer);
  // 清除设备心跳定时器
  if (typeof checkInterval === 'number') {
    clearInterval(checkInterval);
  }
  // 清理后台计时器
  if (backgroundTimer) {
    clearInterval(backgroundTimer);
    backgroundTimer = null;
  }
  document.removeEventListener('visibilitychange', handleVisibilityChange);
});
</script>

<style scoped></style>
