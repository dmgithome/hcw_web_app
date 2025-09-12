import type { App } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { resetSetupStore } from './plugins';

export function setupStore(app: App) {
  const store = createPinia();
  store.use(resetSetupStore);
  store.use(piniaPluginPersistedstate); // 新增插件应用

  app.use(store);
}

export * from './modules';
export * from './subscribe';
export * from './xgen';
export * from './mqtt';
