import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { routeName } from '@/router';
import { useAuthStore, useSystemStore } from '@/store';
import { exeStrategyActions } from '@/utils';
import { getToken } from '@/store/modules/auth/helpers';
import { createDynamicRouteGuard } from './dynamic';

/** 处理路由页面的权限 */
export async function createPermissionGuard(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  next: NavigationGuardNext
) {
  // 动态路由
  const permission = await createDynamicRouteGuard(to, from, next);
  if (!permission) return;

  // 外链路由, 从新标签打开，返回上一个路由
  if (to.meta.href) {
    window.open(to.meta.href);
    next({ path: from.fullPath, replace: true, query: from.query });
    return;
  }

  const auth = useAuthStore();
  const isLogin = Boolean(getToken());
  const permissions = to.meta.permissions || [];
  const systemStore = useSystemStore();
  // const needLogin =
  // 	Boolean(to.meta?.requiresAuth) || Boolean(permissions.length);
  const needLogin =
    systemStore.systemSettings && systemStore.systemSettings.systemExitLoginDisplayPage === 'homepage'
      ? false
      : Boolean(to.meta?.requiresAuth) || Boolean(permissions.length);
  const hasPermission =
    !permissions.length || auth.userInfo.userRole === 'super' || permissions.includes(auth.userInfo.userRole);

  const actions: Common.StrategyAction[] = [
    // 已登录状态跳转登录页，跳转至首页
    // 使用真实的 token 状态判断，避免被 dynamic.ts 中 homepage 模式的 isLogin 覆盖影响
    [
      Boolean(getToken()) && to.name === routeName('login'),
      () => {
        next({ name: routeName('root') });
      }
    ],
    // 不需要登录权限的页面直接通行
    [
      !needLogin,
      () => {
        next();
      }
    ],
    // 未登录状态进入需要登录权限的页面
    [
      !isLogin && needLogin,
      () => {
        const systemStore = useSystemStore();
        const systemSettings =
          systemStore.systemSettings && systemStore.systemSettings.systemExitLoginDisplayPage
            ? systemStore.systemSettings.systemExitLoginDisplayPage
            : () => {
                const _sys = systemStore.initSystemSettings() as unknown as { systemExitLoginDisplayPage: string };
                return _sys && _sys?.systemExitLoginDisplayPage ? _sys.systemExitLoginDisplayPage : 'loginpage';
              };
        if (systemSettings === 'homepage') {
          next({ name: routeName('root') });
        } else {
          const redirect = to.fullPath;
          next({ name: routeName('login'), query: { redirect } });
        }
      }
    ],
    // 登录状态进入需要登录权限的页面，有权限直接通行
    [
      isLogin && needLogin && hasPermission,
      () => {
        next();
      }
    ],
    [
      // 登录状态进入需要登录权限的页面，无权限，重定向到无权限页面
      isLogin && needLogin && !hasPermission,
      () => {
        next({ name: routeName('403') });
      }
    ]
  ];

  exeStrategyActions(actions);
}
