import type { App } from 'vue';
import type { Pinia } from 'pinia';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { resetSetupStore } from './plugins';

let activePiniaInstance: Pinia | null = null;

export function setupStore(app: App) {
  const store = createPinia();
  store.use(resetSetupStore);
  store.use(piniaPluginPersistedstate); // 新增插件应用

  activePiniaInstance = store;
  setActivePinia(store);

  app.use(store);
}

export function getPinia(): Pinia {
  if (!activePiniaInstance) {
    throw new Error('Pinia has not been initialized yet. Call setupStore(app) before using stores.');
  }
  return activePiniaInstance;
}

export * from './modules';
export * from './subscribe';
export * from './xgen';
export * from './mqtt';
