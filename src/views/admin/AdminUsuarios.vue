<template>
  <section>
    <h1>Ajustes</h1>

    <article class="panel">
      <h2>Administradores</h2>

      <ul class="usuarios">
        <li v-for="u in usuarios" :key="u.id">
          <div>
            <strong>{{ u.usuario }}</strong>
            <small>{{ u.nombre }} <template v-if="u.esActual">· sos vos</template></small>
          </div>
          <div class="acciones">
            <button type="button" class="btn btn--borde" @click="cambiarPassword(u)">Cambiar contraseña</button>
            <button v-if="!u.esActual" type="button" class="btn btn--peligro" @click="eliminar(u)">Eliminar</button>
          </div>
        </li>
      </ul>

      <form class="nuevo" @submit.prevent="crear">
        <h3>Agregar administrador</h3>
        <div class="campos">
          <input v-model.trim="nuevo.usuario" type="text" placeholder="Usuario" autocapitalize="none" required />
          <input v-model.trim="nuevo.nombre" type="text" placeholder="Nombre (opcional)" />
          <input v-model="nuevo.password" type="password" placeholder="Contraseña (mín. 8)" autocomplete="new-password" minlength="8" required />
          <button type="submit" class="btn">Crear</button>
        </div>
      </form>
    </article>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { api } from '@/composables/useAdminApi';

const usuarios = ref([]);
const error = ref('');
const nuevo = reactive({ usuario: '', nombre: '', password: '' });

const cargar = async () => {
  try {
    usuarios.value = (await api('/admin/usuarios')).usuarios;
  } catch (e) {
    error.value = e.message;
  }
};

const crear = async () => {
  error.value = '';

  try {
    await api('/admin/usuarios', { method: 'POST', body: { ...nuevo } });
    Object.assign(nuevo, { usuario: '', nombre: '', password: '' });
    await cargar();
  } catch (e) {
    error.value = e.message;
  }
};

const cambiarPassword = async (usuario) => {
  const clave = window.prompt(`Nueva contraseña para ${usuario.usuario} (mínimo 8 caracteres):`);

  if (!clave) return;

  error.value = '';

  try {
    await api(`/admin/usuarios/${usuario.id}`, { method: 'PATCH', body: { password: clave } });
    window.alert('Contraseña actualizada.');
  } catch (e) {
    error.value = e.message;
  }
};

const eliminar = async (usuario) => {
  if (!window.confirm(`¿Eliminar al administrador "${usuario.usuario}"?`)) return;

  error.value = '';

  try {
    await api(`/admin/usuarios/${usuario.id}`, { method: 'DELETE' });
    await cargar();
  } catch (e) {
    error.value = e.message;
  }
};

onMounted(cargar);
</script>

<style lang="scss" scoped>
@use './admin.scss' as *;

h1 {
  margin: 0 0 1rem;
}

.panel {
  @include tarjeta;
  margin-bottom: 1rem;

  h2 {
    margin: 0 0 0.75rem;
    font-size: 1.1rem;
  }

  h3 {
    margin: 1.5rem 0 0.75rem;
    font-size: 1rem;
  }
}

.btn {
  @include boton;

  &--borde {
    @include boton-borde;
  }

  &--peligro {
    @include boton(#fff, $rojo);
    border-color: $rojo;
  }
}

.usuarios {
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.7rem 0;
    border-bottom: 1px solid #f0f0e6;
  }

  small {
    display: block;
    color: #777;
  }
}

.acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.campos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.6rem;

  input {
    @include campo;
  }
}

.error {
  color: $rojo;
}
</style>
