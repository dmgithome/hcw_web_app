import { createApp } from 'vue';
import { useMqttStore } from '@/store/mqtt';
import { updateRequestBaseURL } from '@/service/request';
import App from './App.vue';
import AppLoading from './components/common/app-loading.vue';
import { setupDirectives } from './directives';
import { setupRouter } from './router';
import { setupAssets } from './plugins';
import { setupStore, useNetworkStore } from './store';
import { setupI18n } from './locales';
import { useInventoryStore } from './store/modules/inventory';

async function setupApp() {
  // import assets: js、css
  setupAssets();

  // app loading
  const appLoading = createApp(AppLoading);

  appLoading.mount('#appLoading');

  const app = createApp(App);

  // store plugin: pinia
  setupStore(app);
  const networkStore = useNetworkStore();
  networkStore.initialize();

  // 运行时读取本地保存的后端地址，优先于构建时默认值
  try {
    // Android 构建下锁定使用环境配置的地址，避免被历史的 localhost/127.0.0.1 等覆盖
    const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
    if (isAndroidBuild) {
      updateRequestBaseURL();
    } else {
      const saved = localStorage.getItem('systemSettings');
      if (saved) {
        const obj = JSON.parse(saved);
        const addr = obj?.serverAddress;
        const usingProxy = import.meta.env.VITE_HTTP_PROXY === 'Y';
        if (!usingProxy && typeof addr === 'string' && addr.trim().length > 0) {
          updateRequestBaseURL(addr.trim());
        } else if (usingProxy) {
          // 开发环境走代理，保持默认基址
          updateRequestBaseURL();
        }
      }
    }
  } catch (e) {
    // ignore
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
  const mqttConfig = await fetch(`${baseUrl}mqtt.json`).then(res => res.json());
  mqttStore.initialize(mqttConfig);

  // 将MQTT store暴露到window对象，用于异常恢复
  (window as any).mqttStore = mqttStore;

  // 初始化库存处理器并暴露相关组件
  const { atomicCounter, InventoryStateManager, messageQueues } = await import('./mqtt').then(m => {
    const handlers = m.initInventoryHandlers();
    return {
      atomicCounter: handlers.atomicCounter,
      InventoryStateManager: handlers.InventoryStateManager,
      messageQueues: handlers.messageQueues
    };
  });

  // 暴露MQTT相关组件到window对象
  (window as any).atomicCounter = atomicCounter;
  (window as any).InventoryStateManager = InventoryStateManager;
  (window as any).messageQueues = messageQueues;

  // 启动异常恢复机制
  const inventoryStore = useInventoryStore();
  inventoryStore.startAutoRecovery();
}

setupApp();
