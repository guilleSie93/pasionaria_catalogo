
<template>
    <Sliders />
    <blockquote class="text-display-large">Productos <span>naturales</span>, para naturalizar comer sano.</blockquote>
    <span class="line_division"></span>
    <CategoriesSlider />
    <v-img class="bg-grey-lighten-2" max-height="1500" :src="howBuy" alt="Cómo comprar: paso a paso" cover></v-img>
    <v-img class="bg-grey-lighten-2" max-height="1500" :src="howBuy2" alt="Cómo comprar: formas de pago y envío" cover></v-img>
</template>

<script setup lang="ts">
    import CategoriesSlider from '@/components/CategoriesSlider.vue';
    import Sliders from '@/components/Sliders.vue';
    import howBuy from '@/assets/banners/how_buy.png';
    import howBuy2 from '@/assets/banners/how_buy_2.png';
</script>

<style lang="scss" scoped>
    .text-display-large {
        font-family: 'Six Caps', sans-serif;
        font-weight: 400;                 /* Six Caps tiene un solo peso */
        font-size: clamp(2.4rem, 7vw, 4rem);
        line-height: 1.05;
        letter-spacing: 0.04em;           /* un poco de aire para que respire */
        color: #3f5712;
        text-align: center;
        margin: 5rem 0
    }
    .text-display-large strong {
        color: #e0962a;                 /* dorado más oscuro que #ffbd59 para que se lea */
        font-weight: 700;
    }

    .text-display-large span {                 /* línea decorativa */
        background: linear-gradient(transparent 60%, #ffbd59 60%); /* subrayado marcador */

    }
    .line_division {
        display: block;
        width: 56px;
        height: 3px;
        margin: 0.9rem auto;
        background: #ffbd59;
        border-radius: 2px;
    }
    
</style>