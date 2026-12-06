<template>
  <Navbar />
  <RouterView />
  <WhatsappButton telefono="5493416919142" mensaje="¡Hola! Quisiera hacer una consulta." />
  <Footer/>
</template>

<script setup>
  import Footer from './components/Footer.vue';
  import Navbar from './components/Navbar.vue';
  import WhatsappButton from './components/WhatsappButton.vue';
</script>