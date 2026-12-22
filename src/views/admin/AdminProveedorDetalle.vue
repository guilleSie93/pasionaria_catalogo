<template>
  <section>
    <router-link class="volver" to="/admin/proveedor">← Volver a proveedor</router-link>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="!pedido" class="vacio">Cargando…</p>

    <template v-else>
      <div class="cab">
        <div>
          <h1>{{ pedido.codigo }}</h1>
          <p class="meta">
            {{ fechaHora(pedido.creadoEn) }} · {{ pedido.pedidos.length }} pedido(s)
            <template v-if="pedido.creadoPor"> · cerrado por {{ pedido.creadoPor }}</template>
          </p>
        </div>
        <a class="btn" :href="enlaceProveedor(pedido.codigo, pedido.resumen)" target="_blank" rel="noopener noreferrer">
          Enviar por WhatsApp al proveedor
        </a>
      </div>

      <article class="panel">
        <h2>Total pedido al proveedor</h2>
        <table class="tabla">
          <tbody>
            <tr v-for="fila in pedido.resumen" :key="fila.nombre + fila.unidad">
              <td>{{ fila.nombre }}</td>
              <td class="num">{{ cantidadResumen(fila) }}</td>
              <td v-if="pedido.total !== null" class="num">
                {{ fila.subtotal === null ? 'Sin precio' : moneda(fila.subtotal) }}
              </td>
            </tr>
          </tbody>
        </table>

        <template v-if="pedido.total !== null">
          <p class="total">Total <strong>{{ moneda(pedido.total) }}</strong></p>
          <p class="total">En efectivo ({{ textoAjuste(pedido.ajustePct) }}) <strong>{{ moneda(pedido.totalEfectivo) }}</strong></p>
          <p v-if="!pedido.totalCompleto" class="meta">El total no incluye los productos sin precio.</p>
        </template>
        <p v-else class="meta">Este pedido se cerró sin precios.</p>
      </article>

      <article v-for="p in pedido.pedidos" :key="p.id" class="panel">
        <h2>
          <router-link :to="`/admin/pedidos/${p.codigo}`">{{ p.codigo }}</router-link>
          · {{ p.cliente.nombre }}
        </h2>
        <p class="meta">
          Tel. <a :href="`tel:${p.cliente.telefono}`">{{ p.cliente.telefono }}</a>
          · {{ ETIQUETAS_ESTADO[p.estado] }} · {{ moneda(p.total) }}
        </p>
        <table class="tabla">
          <tbody>
            <tr v-for="item in p.items" :key="item.id">
              <td>{{ item.nombre }}</td>
              <td class="num">{{ cantidadTexto(item.cantidad, item.presentacion) }}</td>
            </tr>
          </tbody>
        </table>
      </article>
    </template>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/composables/useAdminApi';
import { moneda, fechaHora, cantidadTexto, ETIQUETAS_ESTADO } from '@/composables/formato';
import { cantidadResumen, enlaceProveedor } from '@/composables/proveedor';
import { textoAjuste } from '@/composables/costos';

const route = useRoute();
const pedido = ref(null);
const error = ref('');

onMounted(async () => {
  try {
    pedido.value = await api(`/proveedor/${encodeURIComponent(route.params.codigo)}`);
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<style lang="scss" scoped>
@use './admin.scss' as *;

.volver {
  display: inline-block;
  margin-bottom: 1rem;
  color: $verde;
}

.cab {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;

  h1 {
    margin: 0;
  }
}

.meta {
  margin: 0.3rem 0 0.75rem;
  color: #666;
}

.panel {
  @include tarjeta;
  margin-bottom: 1rem;

  h2 {
    margin: 0 0 0.5rem;
    font-size: 1.1rem;
  }

  a {
    color: $verde;
  }
}

.tabla {
  width: 100%;
  border-collapse: collapse;

  td {
    padding: 0.5rem 0.25rem;
    border-bottom: 1px solid #f0f0e6;
  }

  .num {
    text-align: right;
    white-space: nowrap;
  }
}

.total {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin: 0.75rem 0 0;
}

.btn {
  @include boton;
}

.vacio {
  color: #777;
}

.error {
  color: $rojo;
}
</style>
