<template>
  <a
    class="wsp-flotante"
    :href="enlace"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Escribinos por WhatsApp"
    title="Escribinos por WhatsApp"
  >
    <!-- Ícono genérico de chat -->
    <svg
      class="wsp-flotante__icono"
      viewBox="0 0 24 24"
      width="30"
      height="30"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5A8.4 8.4 0 1 1 21 11.5z" />
      <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-.9.7a3.6 3.6 0 0 1-1.6-1.6l.7-.9-1-2L9 9.5z" />
    </svg>
  </a>
</template>

<script setup>
import { computed } from 'vue';

// Número en formato internacional, sin "+", espacios ni guiones.
// +54 9 3416 91-9142  ->  5493416919142
const props = defineProps({
  telefono: { type: String, default: '5493416919142' },
  mensaje: { type: String, default: '¡Hola! Quisiera hacer una consulta.' }
});

const enlace = computed(
  () => `https://wa.me/${props.telefono}?text=${encodeURIComponent(props.mensaje)}`
);
</script>

<style scoped>
/* Fijo en la esquina inferior derecha: acompaña el scroll en todo momento. */
.wsp-flotante {
  position: fixed;
  right: 1.25rem;
  bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  z-index: 1000;

  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background-color: #25d366;
  color: #fff;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.wsp-flotante:hover {
  transform: scale(1.08);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
}

.wsp-flotante:focus-visible {
  outline: 3px solid #434300;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .wsp-flotante {
    transition: none;
  }
}
</style>