const record: AuthRoute.Route = {
  name: 'record',
  path: '/record',
  component: 'basic',
  meta: { title: 'record', icon: 'mdi:menu' },
  children: [
    {
      name: 'record_apply',
      path: '/record/apply',
      component: 'self',
      meta: { title: 'record_apply', icon: 'mdi:menu' }
    },
    {
      name: 'record_callInventoryErrorHandle',
      path: '/record/callInventoryErrorHandle',
      component: 'self',
      meta: { title: 'record_callInventoryErrorHandle', icon: 'mdi:menu' }
    },
    {
      name: 'record_ledger',
      path: '/record/ledger',
      component: 'self',
      meta: { title: 'record_ledger', icon: 'mdi:menu' }
    },
    {
      name: 'record_overtakeHandle',
      path: '/record/overtakeHandle',
      component: 'self',
      meta: { title: 'record_overtakeHandle', icon: 'mdi:menu' }
    },
    { name: 'record_put', path: '/record/put', component: 'self', meta: { title: 'record_put', icon: 'mdi:menu' } },
    {
      name: 'record_return',
      path: '/record/return',
      component: 'self',
      meta: { title: 'record_return', icon: 'mdi:menu' }
    },
    {
      name: 'record_returnStock',
      path: '/record/returnStock',
      component: 'self',
      meta: { title: 'record_returnStock', icon: 'mdi:menu' }
    },
    { name: 'record_take', path: '/record/take', component: 'self', meta: { title: 'record_take', icon: 'mdi:menu' } },
    {
      name: 'record_takeOrReturnConfirm',
      path: '/record/takeOrReturnConfirm',
      component: 'self',
      meta: { title: 'record_takeOrReturnConfirm', icon: 'mdi:menu' }
    },
    {
      name: 'record_trace',
      path: '/record/trace',
      component: 'self',
      meta: { title: 'record_trace', icon: 'mdi:menu' }
    }
  ]
};

export default record;
