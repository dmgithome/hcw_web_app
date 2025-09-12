import { createApp } from 'vue';
import { useMqttStore } from '@/store/mqtt';
import App from './App.vue';
import AppLoading from './components/common/app-loading.vue';
import { setupDirectives } from './directives';
import { setupRouter } from './router';
import { setupAssets } from './plugins';
import { setupStore, useAppStore, useAuthStore } from './store';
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

  await useAppStore().getAppInfo();
  // update the user info when use sso
  await useAuthStore().updateUserInfo();
  // vue custom directives
  setupDirectives(app);

  // vue router
  await setupRouter(app);

  setupI18n(app);

  appLoading.unmount();

  // mount app
  app.mount('#app');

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
