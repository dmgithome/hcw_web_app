const cabinet: AuthRoute.Route = {
  name: 'cabinet',
  path: '/cabinet',
  component: 'basic',
  meta: { title: 'cabinet', icon: 'mdi:menu' },
  children: [
    {
      name: 'cabinet_department',
      path: '/cabinet/department',
      component: 'self',
      meta: { title: 'cabinet_department', icon: 'mdi:menu' }
    },
    {
      name: 'cabinet_dictionary',
      path: '/cabinet/dictionary',
      component: 'self',
      meta: { title: 'cabinet_dictionary', icon: 'mdi:menu' }
    },
    {
      name: 'cabinet_setting',
      path: '/cabinet/setting',
      component: 'self',
      meta: { title: 'cabinet_setting', icon: 'mdi:menu' },
      children: [
        {
          name: 'cabinet_setting_component',
          path: '/cabinet/setting/component',
          component: 'self',
          meta: { title: 'cabinet_setting_component', icon: 'mdi:menu' },
          children: [
            {
              name: 'cabinet_setting_component_auto-apply-setting',
              path: '/cabinet/setting/component/auto-apply-setting',
              component: 'self',
              meta: { title: 'cabinet_setting_component_auto-apply-setting', icon: 'mdi:menu' }
            },
            {
              name: 'cabinet_setting_component_expiry-setting',
              path: '/cabinet/setting/component/expiry-setting',
              component: 'self',
              meta: { title: 'cabinet_setting_component_expiry-setting', icon: 'mdi:menu' }
            },
            {
              name: 'cabinet_setting_component_inventory-setting',
              path: '/cabinet/setting/component/inventory-setting',
              component: 'self',
              meta: { title: 'cabinet_setting_component_inventory-setting', icon: 'mdi:menu' }
            },
            {
              name: 'cabinet_setting_component_nfc-setting',
              path: '/cabinet/setting/component/nfc-setting',
              component: 'self',
              meta: { title: 'cabinet_setting_component_nfc-setting', icon: 'mdi:menu' }
            }
          ]
        }
      ]
    }
  ]
};

export default cabinet;
