import { createRouter, createWebHistory } from 'vue-router';

import Home from '../pages/Home.vue';
import Porfolio from '../pages/Porfolio.vue';
import Carrito from '../components/Carrito.vue';
import { rutasAdmin, protegerAdmin } from './admin-routes'; // nuevo

const routes = [
  {
    path: '/',
    name: 'home',
    component: Home
  },
  {
    path: '/carrito',
    name: 'carrito',
    component: Carrito
  },
  {
    path: '/porfolio',
    name: 'porfolio',
    component: Porfolio
  },
  ...rutasAdmin // nuevo
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

protegerAdmin(router); // nuevo

export default router;