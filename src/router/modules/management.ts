const management: AuthRoute.Route = {
  name: 'management',
  path: '/management',
  component: 'basic',
  meta: { title: 'management', icon: 'mdi:menu' },
  children: [
    {
      name: 'management_Scannerinventory',
      path: '/management/Scannerinventory',
      component: 'self',
      meta: { title: 'management_Scannerinventory', icon: 'mdi:menu' }
    },
    {
      name: 'management_inventory',
      path: '/management/inventory',
      component: 'self',
      meta: { title: 'management_inventory', icon: 'mdi:menu' }
    },
    {
      name: 'management_none',
      path: '/management/none',
      component: 'self',
      meta: { title: 'management_none', icon: 'mdi:menu' }
    },
    {
      name: 'management_readerOrder',
      path: '/management/readerOrder',
      component: 'self',
      meta: { title: 'management_readerOrder', icon: 'mdi:menu' }
    },
    {
      name: 'management_readerOrderReturn',
      path: '/management/readerOrderReturn',
      component: 'self',
      meta: { title: 'management_readerOrderReturn', icon: 'mdi:menu' }
    },
    {
      name: 'management_return',
      path: '/management/return',
      component: 'self',
      meta: { title: 'management_return', icon: 'mdi:menu' }
    },
    {
      name: 'management_hasOrderReturn',
      path: '/management/hasOrderReturn',
      component: 'self',
      meta: { title: 'management_hasOrderReturn', icon: 'mdi:menu' },
      children: []
    },
    {
      name: 'management_single',
      path: '/management/single',
      component: 'self',
      meta: { title: 'management_single', icon: 'mdi:menu' },
      children: []
    }
  ]
};

export default management;
