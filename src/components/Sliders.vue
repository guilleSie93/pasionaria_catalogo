<template>
  <div class="sliders">
    <v-carousel
      crossfade
      :show-arrows="false"
      hide-delimiters
      autoplay
      cycle
      :interval="4000"
        height="min(56.25vw, 75vh)"
    >
      <v-carousel-item v-for="(banner, index) in banners" :key="index">
        <v-img :src="banner" :aspect-ratio="16 / 9" cover />
      </v-carousel-item>
    </v-carousel>
  </div>
</template>

<script lang="ts" setup>
import banner1 from '@/assets/banners/banner_1.png'
import banner2 from '@/assets/banners/banner_2.png'
import banner3 from '@/assets/banners/banner_3.png'
import banner4 from '@/assets/banners/banner_4.png'

const banners = [banner1, banner2, banner3, banner4]
</script>

<style lang="scss" scoped>
.sliders {
  position: relative;
  top: 0px;
}
</style>