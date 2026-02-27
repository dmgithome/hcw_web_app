import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { routeName } from '@/router';
import { useRouteStore, useSystemStore } from '@/store';
import { getToken } from '@/store/modules/auth/helpers';

let systemSettingsInitPromise: Promise<unknown> | null = null;

async function ensureSystemSettings(systemStore: ReturnType<typeof useSystemStore>) {
  if (systemStore.systemSettings?.systemExitLoginDisplayPage) return;

  if (!systemSettingsInitPromise) {
    systemSettingsInitPromise = systemStore.initSystemSettings().finally(() => {
      systemSettingsInitPromise = null;
    });
  }

  await systemSettingsInitPromise;
}

/**
 * 动态路由
 */
export async function createDynamicRouteGuard(
  to: RouteLocationNormalized,
  _from: RouteLocationNormalized,
  next: NavigationGuardNext
) {
  const route = useRouteStore();
  let isLogin = Boolean(getToken());
  const systemStore = useSystemStore();
  const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
  const isPerfDebug = isAndroidBuild && (import.meta.env.DEV || localStorage.getItem('__android_perf_debug') === '1');

  const mark = (name: string) => {
    if (!isPerfDebug || typeof performance === 'undefined') return;
    performance.mark(name);
  };

  const measure = (name: string, start: string, end: string) => {
    if (!isPerfDebug || typeof performance === 'undefined') return;
    try {
      performance.measure(name, start, end);
      const entries = performance.getEntriesByName(name);
      const latest = entries[entries.length - 1];
      if (latest) {
        console.log(`[perf-home] ${name}: ${latest.duration.toFixed(1)}ms`);
      }
    } catch {
      // ignore missing mark
    } finally {
      performance.clearMeasures(name);
    }
  };

  // 获取系统设置systemSettings
  // 方案B：未登录且目标是登录页时，跳过系统设置拉取，避免首启后台请求导致 10s 超时 Toast
  const targetIsLogin = to.name === routeName('login');
  const shouldPrepareSettings = !targetIsLogin || isLogin;

  // 快路径：路由已初始化时不再阻塞等待系统设置刷新，避免每次跳转二次卡顿
  if (shouldPrepareSettings && !systemStore.systemSettings?.systemExitLoginDisplayPage) {
    if (!route.isInitAuthRoute) {
      mark('dynamic_guard_system_settings_start');
      await ensureSystemSettings(systemStore);
      mark('dynamic_guard_system_settings_end');
      measure(
        'dynamic_guard_system_settings_cost',
        'dynamic_guard_system_settings_start',
        'dynamic_guard_system_settings_end'
      );
    } else {
      void ensureSystemSettings(systemStore);
    }
  }

  // 修复系统设置检查逻辑，避免覆盖isLogin状态
  if (systemStore.systemSettings && systemStore.systemSettings.systemExitLoginDisplayPage === 'homepage') {
    // 只有在系统设置为homepage时才强制设为已登录
    isLogin = true;
  }

  // 检查是否是刚刚退出登录的情况
  const justLoggedOut = localStorage.getItem('justLoggedOut') === 'true';
  if (justLoggedOut && to.name === routeName('login')) {
    // 清除标记，允许这次登录页加载
    localStorage.removeItem('justLoggedOut');
    next();
    return false;
  }

  // 初始化权限路由
  if (!route.isInitAuthRoute) {
    // 未登录情况下直接回到登录页，登录成功后再加载权限路由
    if (!isLogin) {
      const toName = to.name as AuthRoute.AllRouteKey;

      if (route.isValidConstantRoute(toName) && !to.meta.requiresAuth) {
        next();
      } else {
        const redirect = to.fullPath;
        next({ name: routeName('login'), query: { redirect } });
      }
      return false;
    }
    mark('dynamic_guard_init_auth_route_start');
    await route.initAuthRoute();
    mark('dynamic_guard_init_auth_route_end');
    measure('dynamic_guard_init_auth_route_cost', 'dynamic_guard_init_auth_route_start', 'dynamic_guard_init_auth_route_end');

    if (to.name === routeName('not-found')) {
      // 动态路由没有加载导致被not-found路由捕获，等待权限路由加载好了，回到之前的路由
      // 若路由是从根路由重定向过来的，重新回到根路由
      const ROOT_ROUTE_NAME: AuthRoute.AllRouteKey = 'root';
      const path = to.redirectedFrom?.name === ROOT_ROUTE_NAME ? '/' : to.fullPath;
      next({ path, replace: true, query: to.query, hash: to.hash });
      return false;
    }
  }

  // 权限路由已经加载，仍然未找到，重定向到404
  if (to.name === routeName('not-found')) {
    next({ name: routeName('404'), replace: true });
    return false;
  }

  return true;
}
