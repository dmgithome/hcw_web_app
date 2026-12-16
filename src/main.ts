import { createApp } from 'vue';
import { useMqttStore } from '@/store/mqtt';
import { updateRequestBaseURL } from '@/service/request';
import { initOtaOnStartup } from '@/utils/ota';
import App from './App.vue';
import AppLoading from './components/common/app-loading.vue';
import { setupDirectives } from './directives';
import { setupRouter } from './router';
import { setupAssets } from './plugins';
import { setupStore, useNetworkStore, useSystemStore } from './store';
import { setupI18n } from './locales';

async function setupApp() {
  // import assets: js、css
  setupAssets();
  const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
  if (isAndroidBuild) {
    document.documentElement.classList.add('android-build');
  }

  // app loading
  const appLoading = createApp(AppLoading);

  appLoading.mount('#appLoading');

  const app = createApp(App);

  // store plugin: pinia
  setupStore(app);
  const networkStore = useNetworkStore();
  networkStore.initialize();
  const systemStore = useSystemStore();

  // 运行时读取本地保存的后端地址，优先于构建时默认值
  try {
    const saved = localStorage.getItem('systemSettings');
    const usingProxy = import.meta.env.VITE_HTTP_PROXY === 'Y';
    let appliedCustom = false;

    if (saved) {
      const obj = JSON.parse(saved);
      const addr = obj?.serverAddress;
      if (!usingProxy && typeof addr === 'string' && addr.trim().length > 0) {
        updateRequestBaseURL(addr.trim());
        appliedCustom = true;
      }
    }

    if (!appliedCustom) {
      updateRequestBaseURL();
    }
  } catch (e) {
    // ignore
    updateRequestBaseURL();
  }

  // 取消主动连通性探测：不在挂载前/后做网络预检查，保持登录页单页承载
  // vue custom directives
  setupDirectives(app);

  // vue router
  await setupRouter(app);

  setupI18n(app);

  appLoading.unmount();

  // mount app
  app.mount('#app');

  // 挂载后不再进行任何后台连通性自检或用户信息预取

  // 初始化MQTT
  const mqttStore = useMqttStore();
  const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  await systemStore.initMqttConfig({ baseUrl });
  // Pinia getters 在选项式写法中以属性访问，不是函数调用
  const mqttConfig = systemStore.getMqttConfig;
  if (mqttConfig) {
    mqttStore.initialize(mqttConfig);
    // 仅初始化一次业务级 MQTT 订阅，避免在客户端 connect 回调里重复注册
    const { initMqttConnection } = await import('./mqtt');
    initMqttConnection();
  } else {
    console.error('[MQTT] 未能加载 MQTT 配置，请检查系统设置或默认配置文件');
  }

  // 将MQTT store暴露到window对象，用于异常恢复
  (window as any).mqttStore = mqttStore;
  // 新装壳允许尚未配置 MQTT。有配置时须先完成本地订阅初始化，断网不影响就绪确认。
  initOtaOnStartup();
}

setupApp();
