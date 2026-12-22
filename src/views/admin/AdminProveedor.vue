<template>
  <section>
    <h1>Pedido a proveedor</h1>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="cargando" class="vacio">Cargando…</p>

    <template v-else>
      <div class="columnas">
        <article class="panel">
          <h2>Pedidos abiertos ({{ abiertos.length }})</h2>
          <p v-if="!abiertos.length" class="vacio">No hay pedidos abiertos.</p>

          <ul v-else class="lista">
            <li v-for="p in abiertos" :key="p.id">
              <input :id="`p-${p.id}`" v-model="elegidos" type="checkbox" :value="p.id" @change="confirmando = false" />
              <label :for="`p-${p.id}`">
                <strong>{{ p.codigo }}</strong> · {{ p.cliente.nombre }}
                <small>{{ p.cliente.telefono }} · {{ ETIQUETAS_ESTADO[p.estado] }} · {{ fechaHora(p.creadoEn) }}</small>
              </label>
              <router-link :to="`/admin/pedidos/${p.codigo}`">Ver</router-link>
            </li>
          </ul>
        </article>

        <article class="panel">
          <h2>Total a pedir</h2>
          <p v-if="!resumen.length" class="vacio">Elegí al menos un pedido.</p>

          <table v-else class="tabla">
            <tbody>
              <tr v-for="fila in costos.lineas" :key="fila.nombre + fila.unidad">
                <td>
                  {{ fila.nombre }}
                  <small v-if="fila.precioUnitario !== null">{{ moneda(fila.precioUnitario) }} por {{ fila.unidad === 'kg' ? 'kg' : 'unidad' }}</small>
                </td>
                <td class="num">{{ cantidadResumen(fila) }}</td>
                <td class="num">{{ fila.subtotal === null ? 'Sin precio' : moneda(fila.subtotal) }}</td>
              </tr>
            </tbody>
          </table>

          <template v-if="resumen.length">
            <p v-if="cargandoPrecios" class="vacio">Cargando precios…</p>
            <p v-if="errorPrecios" class="error" role="alert">
              No se pudieron cargar los precios. Si cerrás ahora, el pedido se guarda sin precio.
              <button type="button" class="btn btn--borde" @click="cargarPrecios">Reintentar</button>
            </p>

            <div class="totales">
              <p class="total">Total <strong id="total">{{ moneda(costos.total) }}</strong></p>

              <div class="ajuste">
                <label for="ajuste-pct">Pago en efectivo</label>
                <select v-model="tipoAjuste" aria-label="Tipo de ajuste">
                  <option value="descuento">Descuento</option>
                  <option value="recargo">Recargo</option>
                </select>
                <input id="ajuste-pct" v-model="porcentaje" type="number" min="0" :max="tipoAjuste === 'descuento' ? 100 : 500" step="0.5" inputmode="decimal" placeholder="0" />
                <span>%</span>
              </div>

              <p class="total">En efectivo <strong id="total-efectivo">{{ moneda(costos.totalEfectivo) }}</strong></p>
              <small v-if="!costos.completo && !cargandoPrecios">El total no incluye los productos sin precio.</small>
            </div>

            <button v-if="!confirmando" type="button" class="btn" :disabled="cargandoPrecios" @click="confirmando = true">
              Cerrar pedido a proveedor
            </button>

            <div v-else class="confirmar">
              <p>Se cierran {{ elegidos.length }} pedido(s) y se abre WhatsApp. No se vuelven a sumar.</p>
              <button type="button" class="btn" :disabled="enviando" @click="cerrar">
                {{ enviando ? 'Cerrando…' : 'Confirmar y enviar' }}
              </button>
              <button type="button" class="btn btn--borde" :disabled="enviando" @click="confirmando = false">
                Volver
              </button>
            </div>
          </template>
        </article>
      </div>

      <article class="panel">
        <h2>Historial</h2>
        <p v-if="!historial.length" class="vacio">Todavía no hay pedidos a proveedor.</p>

        <ul v-else class="lista">
          <li v-for="h in historial" :key="h.id">
            <span class="crece">
              <strong>{{ h.codigo }}</strong>
              <small>{{ fechaHora(h.creadoEn) }} · {{ h.cantidadPedidos }} pedido(s)<template v-if="h.creadoPor"> · {{ h.creadoPor }}</template></small>
              <small v-if="h.total !== null">
                Total {{ moneda(h.total) }} · Efectivo {{ moneda(h.totalEfectivo) }} ({{ textoAjuste(h.ajustePct) }})<template v-if="!h.totalCompleto"> · incompleto</template>
              </small>
            </span>
            <router-link :to="`/admin/proveedor/${h.codigo}`">Ver detalle</router-link>
          </li>
        </ul>
      </article>
    </template>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/composables/useAdminApi';
import { moneda, fechaHora, ETIQUETAS_ESTADO } from '@/composables/formato';
import { resumirProductos, cantidadResumen, enlaceProveedor } from '@/composables/proveedor';
import { cargarCatalogo, ponerPrecios, totalizar, textoAjuste } from '@/composables/costos';

const router = useRouter();

const abiertos = ref([]);
const historial = ref([]);
const elegidos = ref([]);
const cargando = ref(true);
const enviando = ref(false);
const confirmando = ref(false);
const error = ref('');

const resumen = computed(() =>
  resumirProductos(abiertos.value.filter((p) => elegidos.value.includes(p.id)))
);

const catalogo = ref([]);
const cargandoPrecios = ref(true);
const errorPrecios = ref(false);
const tipoAjuste = ref('descuento');
const porcentaje = ref('');

// Porcentaje con signo y dentro de los límites.
const ajustePct = computed(() => {
  const valor = Math.max(0, Number(porcentaje.value) || 0);

  return tipoAjuste.value === 'descuento' ? -Math.min(valor, 100) : Math.min(valor, 500);
});

const costos = computed(() =>
  totalizar(ponerPrecios(resumen.value, catalogo.value), ajustePct.value)
);

const cargarPrecios = async () => {
  cargandoPrecios.value = true;
  errorPrecios.value = false;

  try {
    const datos = await cargarCatalogo();

    if (!Array.isArray(datos)) throw new Error('Respuesta inesperada');

    catalogo.value = datos;
  } catch {
    errorPrecios.value = true;
  } finally {
    cargandoPrecios.value = false;
  }
};

const cargar = async () => {
  try {
    const datos = await api('/proveedor');

    abiertos.value = datos.abiertos;
    historial.value = datos.historial;
    elegidos.value = datos.abiertos.map((p) => p.id);
  } catch (e) {
    error.value = e.message;
  } finally {
    cargando.value = false;
  }
};

const cerrar = async () => {
  error.value = '';
  enviando.value = true;

  // Se abre con el clic para que el navegador no bloquee la ventana.
  const ventana = window.open('', '_blank');
  const resumenEnviado = resumen.value;

  try {
    const { codigo } = await api('/proveedor', {
      method: 'POST',
      body: {
        pedidoIds: [...elegidos.value],
        ajustePct: ajustePct.value,
        precios: costos.value.lineas.map(({ nombre, unidad, precioUnitario }) => ({ nombre, unidad, precioUnitario }))
      }
    });

    if (ventana) {
      ventana.opener = null;
      ventana.location.href = enlaceProveedor(codigo, resumenEnviado);
    }

    // Si la ventana se bloqueó, el detalle tiene el botón para enviar.
    router.push(`/admin/proveedor/${codigo}`);
  } catch (e) {
    ventana?.close();
    await cargar();
    error.value = e.message;
  } finally {
    enviando.value = false;
    confirmando.value = false;
  }
};

onMounted(() => {
  cargar();
  cargarPrecios();
});
</script>

<style lang="scss" scoped>
@use './admin.scss' as *;

h1 {
  margin: 0 0 1rem;
}

.columnas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  align-items: start;
  gap: 1rem;
  margin-bottom: 1rem;
}

.panel {
  @include tarjeta;

  h2 {
    margin: 0 0 0.75rem;
    font-size: 1.1rem;
  }
}

.lista {
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.6rem 0;
    border-bottom: 1px solid #f0f0e6;
  }

  label,
  .crece {
    flex: 1;
    min-width: 0;
  }

  small {
    display: block;
    color: #777;
  }

  a {
    color: $verde;
  }
}

.tabla {
  width: 100%;
  margin-bottom: 1rem;
  border-collapse: collapse;

  td {
    padding: 0.5rem 0.25rem;
    border-bottom: 1px solid #f0f0e6;
  }

  .num {
    text-align: right;
    font-weight: 700;
    white-space: nowrap;
  }
}

.btn {
  @include boton;
  margin-right: 0.5rem;

  &--borde {
    @include boton-borde;
  }
}

.tabla small {
  display: block;
  color: #777;
}

.totales {
  margin-bottom: 1rem;

  .total {
    display: flex;
    justify-content: space-between;
    margin: 0.5rem 0;

    strong {
      font-size: 1.3rem;
    }
  }

  small {
    display: block;
    color: $rojo;
  }
}

.ajuste {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;

  select,
  input {
    @include campo;
    width: auto;
  }

  input {
    width: 6rem;
  }
}

.vacio {
  color: #777;
}

.error {
  color: $rojo;
}
</style>
