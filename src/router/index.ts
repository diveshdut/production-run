import { createRouter, createWebHistory } from '@ionic/vue-router';
import ProductionRunCreatePage from '../pages/ProductionRunCreatePage.vue';
import ProductionRunDetailPage from '../pages/ProductionRunDetailPage.vue';
import ProductionRunListPage from '../pages/ProductionRunListPage.vue';
import LoginPage from '../pages/LoginPage.vue';
import { isAuthenticated } from '../services/authService';

const routes = [
  {
    path: '/',
    redirect: '/production-runs',
  },
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
  },
  {
    path: '/production-runs',
    name: 'production-runs',
    component: ProductionRunListPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/production-runs/create',
    name: 'production-runs-create',
    component: ProductionRunCreatePage,
    meta: { requiresAuth: true },
  },
  {
    path: '/production-runs/:productionRunId',
    name: 'production-runs-detail',
    component: ProductionRunDetailPage,
    props: true,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !isAuthenticated()) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    };
  }

  if (to.path === '/login' && isAuthenticated()) {
    return '/production-runs';
  }

  return true;
});

export default router;
