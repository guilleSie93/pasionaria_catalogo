<template>
  <section>
    <div class="cab">
      <h1>Resumen</h1>

      <div class="periodos" role="group" aria-label="Período">
        <button
          v-for="p in PERIODOS"
          :key="p.valor"
          type="button"
          :class="{ activo: periodo === p.valor }"
          @click="periodo = p.valor"
        >
          {{ p.texto }}
        </button>
      </div>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <template v-if="datos">
      <div class="tarjetas">
        <article class="tarjeta">
          <span>Pedidos</span>
          <strong>{{ datos.totales.pedidos }}</strong>
        </article>
        <article class="tarjeta">
          <span>Ventas</span>
          <strong>{{ moneda(datos.totales.monto) }}</strong>
        </article>
        <article class="tarjeta">
          <span>Ticket promedio</span>
          <strong>{{ moneda(datos.totales.ticketPromedio) }}</strong>
        </article>
      </div>
      <p class="nota">No incluye los pedidos cancelados. Los montos de pedidos sin precio completo se suman parcialmente.</p>

      <div class="columnas">
        <article class="panel">
          <h2>Pedidos por estado</h2>
          <ul class="lista">
            <li v-for="e in datos.porEstado" :key="e.estado">
              <router-link :to="{ path: '/admin/pedidos', query: { estado: e.estado } }">
                <span :class="['insignia', `insignia--${e.estado}`]">{{ ETIQUETAS_ESTADO[e.estado] }}</span>
              </router-link>
              <span class="lista__cant">{{ e.cantidad }}</span>
              <span class="lista__monto">{{ moneda(e.monto) }}</span>
            </li>
          </ul>
        </article>

        <article class="panel">
          <h2>Minorista vs mayorista</h2>
          <ul class="lista">
            <li v-for="c in datos.porCanal" :key="c.canal">
              <span>{{ ETIQUETAS_CANAL[c.canal] }}</span>
              <span class="lista__cant">{{ c.pedidos }}</span>
              <span class="lista__monto">{{ moneda(c.monto) }}</span>
            </li>
          </ul>
        </article>
      </div>

      <article class="panel">
        <h2>Productos más pedidos</h2>

        <p v-if="!datos.topProductos.length" class="vacio">Todavía no hay pedidos en este período.</p>

        <table v-else class="tabla">
          <thead>
            <tr>
              <th>#</th>
              <th>Producto</th>
              <th class="num">Pedidos</th>
              <th class="num">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in datos.topProductos" :key="p.nombre + p.unidad">
              <td>{{ i + 1 }}</td>
              <td>{{ p.nombre }}</td>
              <td class="num">{{ p.pedidos }}</td>
              <td class="num">{{ p.cantidad.toLocaleString('es-AR', { maximumFractionDigits: 2 }) }} {{ p.unidad }}</td>
            </tr>
          </tbody>
        </table>
      </article>
    </template>

    <p v-else-if="!error" class="vacio">Cargando…</p>
  </section>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import { api, consulta } from '@/composables/useAdminApi';
import { moneda, ETIQUETAS_ESTADO, ETIQUETAS_CANAL } from '@/composables/formato';

const PERIODOS = [
  { valor: 'hoy', texto: 'Hoy' },
  { valor: '7d', texto: '7 días' },
  { valor: '30d', texto: '30 días' },
  { valor: 'mes', texto: 'Este mes' },
  { valor: 'todo', texto: 'Todo' }
];

const periodo = ref('7d');
const datos = ref(null);
const error = ref('');

const cargar = async () => {
  error.value = '';

  try {
    datos.value = await api(`/admin/dashboard${consulta({ periodo: periodo.value })}`);
  } catch (e) {
    error.value = e.message;
  }
};

watch(periodo, cargar);
onMounted(cargar);
</script>

<style lang="scss" scoped>
@use './admin.scss' as *;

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

.periodos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;

  button {
    padding: 0.4rem 0.9rem;
    border: 1px solid $verde;
    border-radius: 999px;
    background: #fff;
    color: $verde;
    font: inherit;
    cursor: pointer;

    &.activo {
      background: $verde;
      color: #fff;
    }
  }
}

.tarjetas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
}

.tarjeta {
  @include tarjeta;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;

  span {
    color: #666;
    font-size: 0.9rem;
  }

  strong {
    font-size: 1.7rem;
  }
}

.nota {
  margin: 0.5rem 0 1.5rem;
  color: #777;
  font-size: 0.8rem;
}

.columnas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.panel {
  @include tarjeta;

  h2 {
    margin: 0 0 1rem;
    font-size: 1.1rem;
  }
}

.lista {
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: 1rem;
    padding: 0.55rem 0;
    border-bottom: 1px solid #f0f0e6;

    &:last-child {
      border-bottom: 0;
    }
  }

  &__cant {
    font-weight: 700;
  }

  &__monto {
    min-width: 7rem;
    text-align: right;
    color: #555;
  }

  a {
    text-decoration: none;
  }
}

.insignia {
  &--nuevo { @include insignia(#fff3d6, #8a5a00); }
  &--confirmado { @include insignia(#dbeafe, #1e40af); }
  &--entregado { @include insignia(#dcfce7, #166534); }
  &--cancelado { @include insignia(#fee2e2, #991b1b); }
}

.tabla {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 0.55rem 0.5rem;
    border-bottom: 1px solid #f0f0e6;
    text-align: left;
  }

  .num {
    text-align: right;
    white-space: nowrap;
  }
}

.vacio {
  color: #777;
}

.error {
  color: $rojo;
}
</style>
