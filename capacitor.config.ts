/// <reference types="@capgo/capacitor-updater" />

import type { CapacitorConfig } from '@capacitor/cli';

// Allow dynamic dev server URL via env to avoid hardcoding in repo.
// When CAP_SERVER_URL is provided (e.g. http://localhost:3200),
// Capacitor will load resources from that server (good for live dev).
// In production builds leave it undefined so app uses bundled web assets.
const devUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'com.hv.cabinet',
  appName: 'HV Cabinet',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    ...(devUrl ? { url: devUrl } : {})
  },
  plugins: {
    CapacitorUpdater: {
      // 纯内网自托管模式：禁用 Capgo 云端自动检查与统计上报
      autoUpdate: false,
      statsUrl: '',
      // 安装新版原生 APK 时自动清理旧热更包；失败或旧包自动清理省空间
      resetWhenUpdate: true,
      autoDeleteFailed: true,
      autoDeletePrevious: true,
      // 适配低配 Android 设备冷启动耗时，超时未调用 notifyAppReady 自动回滚
      appReadyTimeout: 15000
    }
  }
};

export default config;
