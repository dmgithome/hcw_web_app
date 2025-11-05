import type { App } from 'vue';
import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router';
import { transformRouteNameToRoutePath } from '@/utils';
import { transformAuthRouteToVueRoutes } from '@/utils/router/transform';
import { constantRoutes } from './routes';
import { scrollBehavior } from './helpers';
import { createRouterGuard } from './guard';

const { VITE_HASH_ROUTE = 'N', VITE_BASE_URL } = import.meta.env;
// Android 端统一使用 Hash 路由，降低 WebView 在 history 模式下的抖动与回退异常
const isAndroidMode = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
const useHash = isAndroidMode || VITE_HASH_ROUTE === 'Y';
const base = (VITE_BASE_URL as any) || '/';

export const router = createRouter({
  history: useHash ? createWebHashHistory(base) : createWebHistory(base),
  routes: transformAuthRouteToVueRoutes(constantRoutes),
  scrollBehavior
});

/** setup vue router. - [安装vue路由] */
export async function setupRouter(app: App) {
  app.use(router);
  createRouterGuard(router);
  await router.isReady();
}

/** 路由名称 */
export const routeName = (key: AuthRoute.AllRouteKey) => key;
/** 路由路径 */
export const routePath = (key: Exclude<AuthRoute.AllRouteKey, 'not-found'>) => transformRouteNameToRoutePath(key);

export * from './routes';
export * from './modules';
