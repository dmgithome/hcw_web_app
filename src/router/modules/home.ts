const home: AuthRoute.Route = {
  name: 'home',
  path: '/home',
  component: 'self',
  meta: {
    title: '首页',
    i18nTitle: 'routes.home',
    requiresAuth: true,
    icon: 'carbon:home'
  }
};

export default home;
