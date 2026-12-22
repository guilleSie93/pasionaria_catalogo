import { ref } from 'vue';
import { api } from './useAdminApi';

// Estado de sesión compartido por todo el panel de administración.
const usuario = ref(null);
const verificada = ref(false);

export function useSesion() {
  // Consulta al servidor una sola vez (o cuando se fuerza).
  const cargarSesion = async (forzar = false) => {
    if (verificada.value && !forzar) return usuario.value;

    try {
      usuario.value = await api('/auth/me');
    } catch {
      usuario.value = null;
    }

    verificada.value = true;

    return usuario.value;
  };

  const iniciarSesion = async (nombreUsuario, password) => {
    usuario.value = await api('/auth/login', {
      method: 'POST',
      body: { usuario: nombreUsuario, password }
    });
    verificada.value = true;
  };

  const cerrarSesion = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      usuario.value = null;
    }
  };

  return { usuario, cargarSesion, iniciarSesion, cerrarSesion };
}
