<template>
  <div class="bg-grey-lighten-3 py-10">
    <div class="w-75 mx-auto my-16">
      <h2 class="text-display-medium">Conocé todos nuestros productos:</h2>

      <v-sheet class="cat-slider mx-auto py-4 bg-transparent" max-width="100%">
        <v-slide-group v-model="activeIndex" center-active :show-arrows="false">
          <v-slide-group-item
            v-for="(item, index) in banners"
            :key="index"
            v-slot="{ isSelected }"
          >
            <div
              :class="['ma-2 cat-slider__item text-center', { 'cat-slider__item--active': isSelected }]"
              @click="irACategoria(item.categoria)"
            >
              <v-card width="110" height="110" rounded="lg" elevation="2" class="mx-auto">
                <v-img :src="item.img" height="100%" cover />
              </v-card>

              <span class="cat-slider__label d-block mt-2 text-caption font-weight-medium">
                {{ item.label }}
              </span>
            </div>
          </v-slide-group-item>
        </v-slide-group>
      </v-sheet>

      <RouterLink to="/porfolio" class="product-porfolio_item-content_buy">
        Ir al catálogo
      </RouterLink>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted } from 'vue'
import frutasSecas from '@/assets/categories/frutas_secas.avif'
import frutosSecos from '@/assets/categories/frutos_secos.jpeg'
import semillas from '@/assets/categories/semillas.webp'
import legumbres from '@/assets/categories/Legumbres.jpg'
import avena from '@/assets/categories/avena.jpeg'
import harinas from '@/assets/categories/harinas.jpeg'
import alunexa from '@/assets/categories/alunexa.webp'
import naturalPop from '@/assets/categories/natural_pop.jpeg'
import maniKing from '@/assets/categories/mani_king.jpeg'
import barritas from '@/assets/categories/barrita.avif'
import granix from '@/assets/categories/granix.png'
import sinTacc from '@/assets/categories/sin_tacc.jpeg'

import { useRouter } from 'vue-router'

const router = useRouter()

const banners = [
  { img: frutasSecas, label: 'Frutas Secas',  categoria: 'Frutas Desecadas' },
  { img: frutosSecos, label: 'Frutos Secos',  categoria: 'Frutas Secas' },
  { img: semillas,    label: 'Semillas',      categoria: 'Semillas' },
  { img: legumbres,   label: 'Legumbres',     categoria: 'Legumbres' },
  { img: avena,       label: 'Avena',         categoria: 'Cereales Y Avenas' },
  { img: harinas,     label: 'Harinas',       categoria: 'Harinas' },
  { img: alunexa,     label: 'Alunexa',       categoria: 'Alunexa (suplementos)' },
  { img: naturalPop,  label: 'Natural Pop',   categoria: 'Premezclas Natural Pop' },
  { img: maniKing,    label: 'Maní King',     categoria: 'Pasta De Mani King' },
  { img: barritas,    label: 'Barritas',      categoria: 'Barritas De Cereal' },
  { img: granix,      label: 'Granix',        categoria: 'Granix' },
  { img: sinTacc,     label: 'Sin TACC',      categoria: 'Productos Libres De Gluten' },
]

const irACategoria = (categoria: string) => {
  router.push({ path: '/porfolio', query: { categoria } })
}

const activeIndex = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  timer = setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % banners.length
  }, 4000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.cat-slider .cat-slider__item {
  transition: transform 0.35s ease, opacity 0.35s ease;
  transform: scale(0.85);
  opacity: 0.65;
  cursor: pointer;
}

.cat-slider .cat-slider__item.cat-slider__item--active {
  transform: scale(1.15);
  opacity: 1;
  z-index: 2;
}
.text-display-medium {
  font-family: 'League Spartan', sans-serif;
  font-size: clamp(1.4rem, 5vw, 2rem);
  font-weight: 500;
  color: #6b7a45;
  margin: 0;
  text-align: center;

}
.product-porfolio_item-content_buy {
    font-family: 'League Spartan', sans-serif;
    display: flex;
    border-radius: 5px;
    background-color: #434300;
    color: #fff;
    padding: 0.5rem 1rem;
    cursor: pointer;
    margin: auto;
    width: fit-content;
    text-decoration: none;
}
</style>
