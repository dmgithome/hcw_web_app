<template>
	<n-config-provider :theme="theme.naiveTheme" :theme-overrides="theme.naiveThemeOverrides" :locale="zhCN"
		:date-locale="dateZhCN" class="h-full">
		<naive-provider>
			<router-view />
		</naive-provider>
	</n-config-provider>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { dateZhCN, zhCN, enUS, dateEnUS } from "naive-ui";
import { fetchSettings } from "@/service";
import { subscribeStore, useAppStore, useThemeStore, useVeinStore } from "@/store";
import { useGlobalEvents } from "@/composables";
import { settings } from "@/utils";
// import { registerCustomComponent } from '@/views/amis/CustomComponent';
import { setLocale } from "@/locales";
import { getToken } from "@/store/modules/auth/helpers";
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '@/store';

import { checkInterval } from "./mqtt"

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
// 获取设备列表
deviceStore.fetchDevices();

// //调用初始化系统设置方法
systemStore.initSystemSettings();
systemStore.initBusinessSettings()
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

const mqttStore = useMqttStore();

onMounted(async () => {
	// 调用接口
	console.log("开始检测设备状态");
	veinStore.initDevices();
	veinStore.startDetection();
});

onUnmounted(() => {
	// 清除设备心跳定时器
	if (typeof checkInterval === 'number') {
		clearInterval(checkInterval);
	}
});

const lastActivityTime = ref(Date.now());
let inactivityTimer: NodeJS.Timeout | null = null;

// 重置活动时间的函数
const resetActivityTimer = () => {
  lastActivityTime.value = Date.now();
  if (inactivityTimer) clearTimeout(inactivityTimer);
  
  const timeout = systemStore.systemSettings?.noOperationExitLoginWaitTime || 1800; // 默认30分钟
  inactivityTimer = setTimeout(() => {
    auth.resetAuthStore();
  }, timeout * 1000);
};

onMounted(() => {
  // 监听用户活动
  window.addEventListener('mousemove', resetActivityTimer);
  window.addEventListener('keydown', resetActivityTimer);
  window.addEventListener('click', resetActivityTimer);
  
  // 初始化计时器
  resetActivityTimer();
});
onUnmounted(() => {
  window.removeEventListener('mousemove', resetActivityTimer);
  window.removeEventListener('keydown', resetActivityTimer);
  window.removeEventListener('click', resetActivityTimer);
  
  if (inactivityTimer) clearTimeout(inactivityTimer);
});
</script>

<style scoped></style>

