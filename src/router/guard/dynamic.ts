import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { routeName } from '@/router';
import { useRouteStore, useSystemStore } from '@/store';
import { getToken } from '@/store/modules/auth/helpers';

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
  let sysExitLoginDisplayPage = 'loginpage';

  // 获取系统设置systemSettings
  // 方案B：未登录且目标是登录页时，跳过系统设置拉取，避免首启后台请求导致 10s 超时 Toast
  const targetIsLogin = to.name === routeName('login');
  if (!targetIsLogin || isLogin) {
    if (!systemStore.systemSettings || !systemStore.systemSettings.systemExitLoginDisplayPage) {
      await systemStore.initSystemSettings();
    }
  }

  // 修复系统设置检查逻辑，避免覆盖isLogin状态
  if (systemStore.systemSettings && systemStore.systemSettings.systemExitLoginDisplayPage === 'homepage') {
    sysExitLoginDisplayPage = systemStore.systemSettings.systemExitLoginDisplayPage;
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
    await route.initAuthRoute();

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
