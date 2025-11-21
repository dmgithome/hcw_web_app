const dev: AuthRoute.Route = {
  name: 'dev',
  path: '/dev',
  component: 'basic',
  meta: { title: 'dev', icon: 'mdi:menu' },
  children: [
    {
      name: 'dev_page-overview',
      path: '/dev/page-overview',
      component: 'self',
      meta: { title: 'dev_page-overview', icon: 'mdi:menu' }
    }
  ]
};

export default dev;
