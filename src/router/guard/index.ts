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
  router.beforeEach(async (to, from, next) => {
    // 开始 loadingBar
    window.$loadingBar?.start();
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
    // 设置document title
    useTitle(to.meta.i18nTitle ? $t(to.meta.i18nTitle) : to.meta.title);
    // 结束 loadingBar
    window.$loadingBar?.finish();
  });
}
