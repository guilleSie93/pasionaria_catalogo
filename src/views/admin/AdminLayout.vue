<template>
  <div class="admin">
    <header class="admin__barra">
      <strong class="admin__marca">Pasionaria · Admin</strong>

      <nav class="admin__nav" aria-label="Administración">
        <router-link to="/admin" exact-active-class="activo">Resumen</router-link>
        <router-link to="/admin/pedidos" active-class="activo">Pedidos</router-link>
        <router-link to="/admin/proveedor" active-class="activo">Proveedor</router-link>
        <router-link to="/admin/ajustes" active-class="activo">Ajustes</router-link>
      </nav>

      <div class="admin__usuario">
        <span>{{ usuario?.nombre || usuario?.usuario }}</span>
        <button type="button" @click="salir">Salir</button>
      </div>
    </header>

    <main class="admin__contenido">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { useSesion } from '@/composables/useSesion';

const router = useRouter();
const { usuario, cerrarSesion } = useSesion();

const salir = async () => {
  await cerrarSesion();
  router.push('/admin/login');
};
</script>

<style lang="scss" scoped>
@use './admin.scss' as *;

.admin {
  min-height: 100vh;
  background: $fondo;
  color: $texto;

  &__barra {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.5rem;
    padding: 0.75rem 1.5rem;
    background: $verde;
    color: #fff;
  }

  &__marca {
    font-size: 1.05rem;
  }

  &__nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    flex: 1;

    a {
      padding: 0.4rem 0.8rem;
      border-radius: 6px;
      color: #fff;
      text-decoration: none;

      &:hover {
        background: rgba(255, 255, 255, 0.15);
      }

      &.activo {
        background: $naranja;
        color: $texto;
        font-weight: 600;
      }
    }
  }

  &__usuario {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.9rem;

    button {
      padding: 0.3rem 0.8rem;
      border: 1px solid rgba(255, 255, 255, 0.6);
      border-radius: 6px;
      background: transparent;
      color: #fff;
      font: inherit;
      cursor: pointer;
    }
  }

  &__contenido {
    max-width: 1200px;
    margin: 0 auto;
    padding: 1.5rem;

    @media (max-width: 520px) {
      padding: 1rem 0.75rem;
    }
  }
}
</style>
