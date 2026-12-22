<template>
  <section>
    <router-link class="volver" to="/admin/pedidos">← Volver a pedidos</router-link>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="cargando" class="vacio">Cargando…</p>

    <template v-if="pedido">
      <div class="cab">
        <div>
          <h1>Pedido {{ pedido.codigo }}</h1>
          <p class="meta">
            {{ fechaHora(pedido.creadoEn) }} ·
            {{ ETIQUETAS_CANAL[pedido.canal] }}
            <template v-if="pedido.creadoPor"> · cargado por {{ pedido.creadoPor }}</template>
          </p>
        </div>

        <label class="estado">
          Estado
          <select :value="pedido.estado" :disabled="guardando" @change="cambiarEstado($event.target.value)">
            <option v-for="(texto, valor) in ETIQUETAS_ESTADO" :key="valor" :value="valor">{{ texto }}</option>
          </select>
        </label>
      </div>

      <div class="columnas">
        <article class="panel">
          <h2>Cliente</h2>
          <p><strong>{{ pedido.cliente.nombre }}</strong></p>
          <p>
            Teléfono: <a :href="`tel:${pedido.cliente.telefono}`">{{ pedido.cliente.telefono }}</a>
          </p>
          <p v-if="pedido.proveedorCodigo">
            Cerrado en <router-link :to="`/admin/proveedor/${pedido.proveedorCodigo}`">{{ pedido.proveedorCodigo }}</router-link>
          </p>
          <p>Forma de pago: {{ pedido.formaPago || 'Sin indicar' }}</p>
          <p v-if="pedido.recargoPct !== null">Recargo mayorista aplicado: {{ pedido.recargoPct }}%</p>
        </article>

        <article class="panel">
          <h2>Notas internas</h2>
          <textarea v-model="notas" rows="4" maxlength="1000" placeholder="Anotaciones sobre el pedido"></textarea>
          <button type="button" class="btn" :disabled="guardando || notas === (pedido.notas || '')" @click="guardarNotas">
            Guardar notas
          </button>
        </article>
      </div>

      <article class="panel">
        <h2>Productos ({{ pedido.items.length }})</h2>

        <div class="tabla-caja">
          <table class="tabla">
            <thead>
              <tr>
                <th>Producto</th>
                <th class="num">Cantidad</th>
                <th class="num">Precio unit.</th>
                <th class="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in pedido.items" :key="item.id">
                <td>
                  {{ item.nombre }}
                  <small v-if="item.categoria">{{ item.categoria }}</small>
                </td>
                <td class="num">{{ cantidadTexto(item.cantidad, item.presentacion) }}</td>
                <td class="num">{{ item.precioUnitario === null ? 'Sin precio' : moneda(item.precioUnitario) }}</td>
                <td class="num">{{ item.subtotal === null ? 'Sin precio' : moneda(item.subtotal) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p class="total">
          Total: <strong>{{ moneda(pedido.total) }}</strong>
          <small v-if="!pedido.totalCompleto">Hay productos sin precio: el total es parcial.</small>
        </p>
      </article>
    </template>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/composables/useAdminApi';
import {
  moneda, fechaHora, cantidadTexto, ETIQUETAS_ESTADO, ETIQUETAS_CANAL
} from '@/composables/formato';

const route = useRoute();

const pedido = ref(null);
const notas = ref('');
const cargando = ref(false);
const guardando = ref(false);
const error = ref('');

const asignar = (datos) => {
  pedido.value = datos;
  notas.value = datos.notas || '';
};

const cargar = async () => {
  cargando.value = true;

  try {
    asignar(await api(`/pedidos/${encodeURIComponent(route.params.codigo)}`));
  } catch (e) {
    error.value = e.message;
  } finally {
    cargando.value = false;
  }
};

const actualizar = async (cambios) => {
  guardando.value = true;
  error.value = '';

  try {
    asignar(
      await api(`/pedidos/${encodeURIComponent(pedido.value.codigo)}`, {
        method: 'PATCH',
        body: cambios
      })
    );
  } catch (e) {
    error.value = e.message;
  } finally {
    guardando.value = false;
  }
};

const cambiarEstado = (estado) => actualizar({ estado });
const guardarNotas = () => actualizar({ notas: notas.value });

onMounted(cargar);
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
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;

  h1 {
    margin: 0;
  }
}

.meta {
  margin: 0.3rem 0 0;
  color: #666;
}

.estado {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.8rem;
  color: #666;

  select {
    @include campo;
    width: auto;
    min-width: 170px;
  }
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
    margin: 0 0 0.75rem;
    font-size: 1.1rem;
  }

  p {
    margin: 0.35rem 0;
  }

  textarea {
    @include campo;
    resize: vertical;
    margin-bottom: 0.75rem;
  }
}

.btn {
  @include boton;
}

.tabla-caja {
  overflow-x: auto;
}

.tabla {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 0.6rem 0.5rem;
    border-bottom: 1px solid #f0f0e6;
    text-align: left;
    vertical-align: top;
  }

  small {
    display: block;
    color: #777;
  }

  .num {
    text-align: right;
    white-space: nowrap;
  }
}

.total {
  margin: 1rem 0 0;
  text-align: right;
  font-size: 1.1rem;

  strong {
    font-size: 1.5rem;
  }

  small {
    display: block;
    color: $rojo;
    font-size: 0.8rem;
  }
}

.vacio {
  color: #777;
}

.error {
  color: $rojo;
}
</style>
