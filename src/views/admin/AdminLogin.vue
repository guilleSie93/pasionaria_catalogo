<template>
  <main class="login">
    <form class="login__form" @submit.prevent="entrar">
      <h1>Administración</h1>
      <p class="login__sub">Ingresá con tu usuario de administrador.</p>

      <label for="usuario">Usuario</label>
      <input
        id="usuario"
        v-model.trim="usuarioForm"
        type="text"
        autocomplete="username"
        autocapitalize="none"
        required
      />

      <label for="password">Contraseña</label>
      <input
        id="password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
      />

      <p v-if="error" class="login__error" role="alert">{{ error }}</p>

      <button type="submit" :disabled="enviando">
        {{ enviando ? 'Ingresando…' : 'Ingresar' }}
      </button>
    </form>
  </main>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSesion } from '@/composables/useSesion';

const route = useRoute();
const router = useRouter();
const { iniciarSesion } = useSesion();

const usuarioForm = ref('');
const password = ref('');
const error = ref('');
const enviando = ref(false);

const entrar = async () => {
  error.value = '';
  enviando.value = true;

  try {
    await iniciarSesion(usuarioForm.value, password.value);

    // Solo se acepta una ruta interna como destino.
    const destino = String(route.query.redirect || '');

    router.push(destino.startsWith('/admin') ? destino : '/admin');
  } catch (e) {
    error.value = e.message;
    password.value = '';
  } finally {
    enviando.value = false;
  }
};
</script>

<style lang="scss" scoped>
@use './admin.scss' as *;

.login {
  display: flex;
  justify-content: center;
  padding: 3rem 1rem;
  color: $texto;

  &__form {
    @include tarjeta;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 100%;
    max-width: 380px;

    h1 {
      margin: 0;
      font-size: 1.6rem;
    }

    label {
      margin-top: 0.5rem;
      font-weight: 600;
    }

    input {
      @include campo;
    }

    button {
      @include boton;
      margin-top: 1rem;
    }
  }

  &__sub {
    margin: 0 0 0.5rem;
    color: #666;
  }

  &__error {
    margin: 0.5rem 0 0;
    color: $rojo;
  }
}
</style>
