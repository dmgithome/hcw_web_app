const system: AuthRoute.Route = {
  name: 'system',
  path: '/system',
  component: 'basic',
  meta: { title: 'system', icon: 'mdi:menu' },
  children: [
    {
      name: 'system_error',
      path: '/system/error',
      component: 'self',
      meta: { title: 'system_error', icon: 'mdi:menu' }
    },
    {
      name: 'system_interface',
      path: '/system/interface',
      component: 'self',
      meta: { title: 'system_interface', icon: 'mdi:menu' }
    },
    { name: 'system_log', path: '/system/log', component: 'self', meta: { title: 'system_log', icon: 'mdi:menu' } },
    {
      name: 'system_setting',
      path: '/system/setting',
      component: 'self',
      meta: { title: 'system_setting', icon: 'mdi:menu' }
    },
    { name: 'system_user', path: '/system/user', component: 'self', meta: { title: 'system_user', icon: 'mdi:menu' } },
    {
      name: 'system_view-manager',
      path: '/system/view-manager',
      component: 'self',
      meta: { title: 'system_view-manager', icon: 'mdi:menu' },
      children: []
    }
  ]
};

export default system;
