declare namespace PageRoute {
  /**
   * the root route key
   * @translate 根路由
   */
  type RootRouteKey = 'root';

  /**
   * the not found route, which catch the invalid route path
   * @translate 未找到路由(捕获无效路径的路由)
   */
  type NotFoundRouteKey = 'not-found';

  /**
   * the route key
   * @translate 页面路由
   */
  type RouteKey =
    | '403'
    | '404'
    | '500'
    | 'alert'
    | 'alert_expiry'
    | 'alert_inventory'
    | 'alert_overtake'
    | 'alert_take'
    | 'apply'
    | 'blank-page'
    | 'cabinet'
    | 'cabinet_department'
    | 'cabinet_dictionary'
    | 'cabinet_setting'
    | 'cabinet_setting_component'
    | 'cabinet_setting_component_auto-apply-setting'
    | 'cabinet_setting_component_expiry-setting'
    | 'cabinet_setting_component_inventory-setting'
    | 'cabinet_setting_component_nfc-setting'
    | 'constant-page'
    | 'dashboard'
    | 'dashboard_analysis'
    | 'dashboard_workbench'
    | 'doorhome'
    | 'home'
    | 'home_takeConfirm'
    | 'inventory'
    | 'inventory_batch'
    | 'inventory_subcode'
    | 'inventory_unique'
    | 'login'
    | 'management'
    | 'management_Scannerinventory'
    | 'management_hasOrderReturn'
    | 'management_hasOrderReturn'
    | 'management_inventory'
    | 'management_none'
    | 'management_readerOrder'
    | 'management_readerOrderReturn'
    | 'management_return'
    | 'management_single'
    | 'management_single'
    | 'not-found'
    | 'record'
    | 'record_apply'
    | 'record_callInventoryErrorHandle'
    | 'record_overtakeHandle'
    | 'record_put'
    | 'record_return'
    | 'record_returnStock'
    | 'record_take'
    | 'record_takeOrReturnConfirm'
    | 'record_trace'
    | 'system'
    | 'system_error'
    | 'system_interface'
    | 'system_log'
    | 'system_setting'
    | 'system_user'
    | 'takeandreturn'
    | 'takeandreturn_readerreturn'
    | 'takeandreturn_readertake';

  /**
   * last degree route key, which has the page file
   * @translate 最后一级路由(该级路有对应的页面文件)
   */
  type LastDegreeRouteKey = Extract<
    RouteKey,
    | '403'
    | '404'
    | '500'
    | 'alert_expiry'
    | 'alert_inventory'
    | 'alert_overtake'
    | 'alert_take'
    | 'apply'
    | 'blank-page'
    | 'cabinet_department'
    | 'cabinet_dictionary'
    | 'cabinet_setting'
    | 'cabinet_setting_component'
    | 'cabinet_setting_component_auto-apply-setting'
    | 'cabinet_setting_component_expiry-setting'
    | 'cabinet_setting_component_inventory-setting'
    | 'cabinet_setting_component_nfc-setting'
    | 'constant-page'
    | 'dashboard_analysis'
    | 'dashboard_workbench'
    | 'doorhome'
    | 'home'
    | 'home_takeConfirm'
    | 'inventory_batch'
    | 'inventory_subcode'
    | 'inventory_unique'
    | 'login'
    | 'management_Scannerinventory'
    | 'management_hasOrderReturn'
    | 'management_hasOrderReturn'
    | 'management_inventory'
    | 'management_none'
    | 'management_readerOrder'
    | 'management_readerOrderReturn'
    | 'management_return'
    | 'management_single'
    | 'management_single'
    | 'not-found'
    | 'record_apply'
    | 'record_callInventoryErrorHandle'
    | 'record_overtakeHandle'
    | 'record_put'
    | 'record_return'
    | 'record_returnStock'
    | 'record_take'
    | 'record_takeOrReturnConfirm'
    | 'record_trace'
    | 'system_error'
    | 'system_interface'
    | 'system_log'
    | 'system_setting'
    | 'system_user'
    | 'takeandreturn_readerreturn'
    | 'takeandreturn_readertake'
  >;
}
