const management: AuthRoute.Route = {
  name: 'management',
  path: '/management',
  component: 'basic',
  meta: { title: 'management', icon: 'mdi:menu' },
  children: [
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
    }
  ]
};

export default management;
