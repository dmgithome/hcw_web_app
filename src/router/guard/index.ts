import type { Router } from 'vue-router';
import { useTitle } from '@vueuse/core';
import { routeName } from '@/router';
import { $t } from '@/locales';
import { useNetworkStore } from '@/store/modules/network';
import { createPermissionGuard } from './permission';

/**
 * 路由守卫函数
 * @param router - 路由实例
 */
export function createRouterGuard(router: Router) {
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
      // ignore
    } finally {
      performance.clearMeasures(name);
    }
  };

  router.beforeEach(async (to, from, next) => {
    // 开始 loadingBar
    window.$loadingBar?.start();
    mark('router_before_each_start');
    const networkStore = useNetworkStore();
    if (networkStore.isOffline && to.name !== routeName('login')) {
      next({ name: routeName('login'), query: { reason: 'offline' } });
      window.$loadingBar?.finish();
      return;
    }
    // 页面跳转权限处理
    await createPermissionGuard(to, from, next);
  });
  router.afterEach(to => {
    mark('router_after_each_end');
    measure('router_guard_total', 'router_before_each_start', 'router_after_each_end');
    measure('router_push_to_after_each', 'router_push_start', 'router_after_each_end');
    // 设置document title
    useTitle(to.meta.i18nTitle ? $t(to.meta.i18nTitle) : to.meta.title);
    // 结束 loadingBar
    window.$loadingBar?.finish();
  });
}
