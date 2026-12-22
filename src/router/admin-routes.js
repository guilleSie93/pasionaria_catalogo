// Rutas y protección del panel de administración.
//
// En tu router (src/router/index.js):
//   import { rutasAdmin, protegerAdmin } from './admin-routes';
//   const router = createRouter({ history: ..., routes: [ ...tusRutas, ...rutasAdmin ] });
//   protegerAdmin(router);
//   export default router;
import { useSesion } from '@/composables/useSesion';

export const rutasAdmin = [
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/admin/AdminLogin.vue')
  },
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiereAdmin: true },
    children: [
      { path: '', name: 'admin-resumen', component: () => import('@/views/admin/AdminDashboard.vue') },
      { path: 'pedidos', name: 'admin-pedidos', component: () => import('@/views/admin/AdminPedidos.vue') },
      { path: 'pedidos/:codigo', name: 'admin-pedido', component: () => import('@/views/admin/AdminPedidoDetalle.vue') },
      { path: 'proveedor', name: 'admin-proveedor', component: () => import('@/views/admin/AdminProveedor.vue') },
      { path: 'proveedor/:codigo', name: 'admin-proveedor-detalle', component: () => import('@/views/admin/AdminProveedorDetalle.vue') },
      { path: 'ajustes', name: 'admin-ajustes', component: () => import('@/views/admin/AdminUsuarios.vue') }
    ]
  }
];

export function protegerAdmin(router) {
  router.beforeEach(async (to) => {
    const { cargarSesion } = useSesion();

    if (to.matched.some((ruta) => ruta.meta.requiereAdmin)) {
      const usuario = await cargarSesion();

      if (!usuario) {
        return { path: '/admin/login', query: { redirect: to.fullPath } };
      }
    }

    // Quien ya inició sesión no necesita ver el login.
    if (to.path === '/admin/login' && (await cargarSesion())) {
      return { path: '/admin' };
    }

    return true;
  });
}
