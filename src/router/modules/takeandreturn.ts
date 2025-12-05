const takeandreturn: AuthRoute.Route = {
  name: 'takeandreturn',
  path: '/takeandreturn',
  component: 'basic',
  meta: { title: 'takeandreturn', icon: 'mdi:menu' },
  children: [
    {
      name: 'takeandreturn_readerreturn',
      path: '/takeandreturn/readerreturn',
      component: 'self',
      meta: { title: 'takeandreturn_readerreturn', icon: 'mdi:menu' }
    },
    {
      name: 'takeandreturn_readertake',
      path: '/takeandreturn/readertake',
      component: 'self',
      meta: { title: 'takeandreturn_readertake', icon: 'mdi:menu' }
    },
    {
      name: 'takeandreturn_transfer',
      path: '/takeandreturn/transfer',
      component: 'self',
      meta: { title: 'takeandreturn_transfer', icon: 'mdi:menu' }
    }
  ]
};

export default takeandreturn;
