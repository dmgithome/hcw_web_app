const inventory: AuthRoute.Route = {
  name: 'alert',
  path: '/alert',
  component: 'basic',
  meta: { title: 'alert', icon: 'mdi:menu' },
  children: [
    {
      name: 'alert_inventory',
      path: '/alert/inventory',
      component: 'self',
      meta: { title: 'alert_inventory', icon: 'mdi:menu' }
    },
    {
      name: 'inventory_task',
      path: '/inventory/task',
      component: 'self',
      meta: { title: 'inventory_task', icon: 'mdi:menu' }
    },
    {
      name: 'inventory_task_detail',
      path: '/inventory/task/detail',
      component: 'self',
      meta: { title: 'inventory_task_detail', icon: 'mdi:menu', hide: true }
    }
  ]
};

export default inventory;
