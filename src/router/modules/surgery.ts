const surgery: AuthRoute.Route = {
  name: 'surgery',
  path: '/surgery',
  component: 'basic',
  meta: { title: 'surgery', icon: 'mdi:menu' },
  children: [
    {
      name: 'surgery_surgeryreturn',
      path: '/surgery/surgeryreturn',
      component: 'self',
      meta: { title: 'surgery_surgeryreturn', icon: 'mdi:menu' }
    }
  ]
};

export default surgery;
