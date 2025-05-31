import type { RouteComponent } from 'vue-router';

export const views: Record<
  PageRoute.LastDegreeRouteKey,
  RouteComponent | (() => Promise<{ default: RouteComponent }>)
> = {
  403: () => import('./_builtin/403/index.vue'),
  404: () => import('./_builtin/404/index.vue'),
  500: () => import('./_builtin/500/index.vue'),
  'constant-page': () => import('./_builtin/constant-page/index.vue'),
  login: () => import('./_builtin/login/index.vue'),
  'not-found': () => import('./_builtin/not-found/index.vue'),
  alert_expiry: () => import('./alert/expiry/index.vue'),
  alert_inventory: () => import('./alert/inventory/index.vue'),
  alert_overtake: () => import('./alert/overtake/index.vue'),
  alert_take: () => import('./alert/take/index.vue'),
  apply: () => import('./apply/index.vue'),
  cabinet_department: () => import('./cabinet/department/index.vue'),
  cabinet_dictionary: () => import('./cabinet/dictionary/index.vue'),
  'cabinet_setting_component_auto-apply-setting': () =>
    import('./cabinet/setting/component/auto-apply-setting/index.vue'),
  'cabinet_setting_component_expiry-setting': () => import('./cabinet/setting/component/expiry-setting/index.vue'),
  cabinet_setting_component: () => import('./cabinet/setting/component/index.vue'),
  'cabinet_setting_component_inventory-setting': () =>
    import('./cabinet/setting/component/inventory-setting/index.vue'),
  cabinet_setting: () => import('./cabinet/setting/index.vue'),
  dashboard_analysis: () => import('./dashboard/analysis/index.vue'),
  dashboard_workbench: () => import('./dashboard/workbench/index.vue'),
  home: () => import('./home/index.vue'),
  inventory_batch: () => import('./inventory/batch/index.vue'),
  inventory_subcode: () => import('./inventory/subcode/index.vue'),
  inventory_unique: () => import('./inventory/unique/index.vue'),
  management_inventory: () => import('./management/inventory/index.vue'),
  management_none: () => import('./management/none/index.vue'),
  management_return: () => import('./management/return/index.vue'),
  management_single: () => import('./management/single/index.vue'),
  record_apply: () => import('./record/apply/index.vue'),
  record_put: () => import('./record/put/index.vue'),
  record_return: () => import('./record/return/index.vue'),
  record_returnStock: () => import('./record/returnStock/index.vue'),
  record_take: () => import('./record/take/index.vue'),
  record_trace: () => import('./record/trace/index.vue'),
  system_error: () => import('./system/error/index.vue'),
  system_interface: () => import('./system/interface/index.vue'),
  system_setting: () => import('./system/setting/index.vue'),
  system_user: () => import('./system/user/index.vue')
};
