<template>
  <section>
    <div class="cab">
      <h1>Pedidos</h1>
      <router-link class="btn" to="/admin/proveedor">Nuevo pedido mayorista</router-link>
    </div>

    <form class="filtros" @submit.prevent="aplicar">
      <input v-model.trim="filtros.q" type="search" placeholder="Buscar por código, nombre o teléfono" />

      <select v-model="filtros.estado" aria-label="Estado">
        <option value="">Todos los estados</option>
        <option v-for="(texto, valor) in ETIQUETAS_ESTADO" :key="valor" :value="valor">{{ texto }}</option>
      </select>

      <select v-model="filtros.canal" aria-label="Canal">
        <option value="">Minorista y mayorista</option>
        <option v-for="(texto, valor) in ETIQUETAS_CANAL" :key="valor" :value="valor">{{ texto }}</option>
      </select>

      <select v-model="filtros.cierre" aria-label="Cierre">
        <option value="">Abiertos y cerrados</option>
        <option value="abierto">Abiertos</option>
        <option value="cerrado">Cerrados (pedidos al proveedor)</option>
      </select>

      <label>Desde <input v-model="filtros.desde" type="date" /></label>
      <label>Hasta <input v-model="filtros.hasta" type="date" /></label>

      <button type="submit" class="btn">Filtrar</button>
      <button type="button" class="btn btn--borde" @click="limpiar">Limpiar</button>
    </form>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="tabla-caja">
      <table v-if="pedidos.length" class="tabla">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Fecha</th>
            <th>Cliente</th>
            <th>Canal</th>
            <th>Estado</th>
            <th class="num">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in pedidos" :key="p.id" @click="abrir(p)">
            <td>
              <router-link :to="`/admin/pedidos/${p.codigo}`" @click.stop>{{ p.codigo }}</router-link>
            </td>
            <td>{{ fechaHora(p.creadoEn) }}</td>
            <td>
              {{ p.cliente.nombre }}
              <small>{{ p.cliente.telefono }}</small>
            </td>
            <td>{{ ETIQUETAS_CANAL[p.canal] }}</td>
            <td>
              <span :class="['insignia', `insignia--${p.estado}`]">{{ ETIQUETAS_ESTADO[p.estado] }}</span>
              <small v-if="p.proveedorCodigo">Cerrado · {{ p.proveedorCodigo }}</small>
            </td>
            <td class="num">
              {{ moneda(p.total) }}
              <small v-if="!p.totalCompleto" title="Algún producto no tenía precio">incompleto</small>
            </td>
          </tr>
        </tbody>
      </table>

      <p v-else-if="!cargando && !error" class="vacio">No hay pedidos con esos filtros.</p>
      <p v-if="cargando" class="vacio">Cargando…</p>
    </div>

    <div v-if="total > LIMITE" class="paginas">
      <button type="button" class="btn btn--borde" :disabled="pagina === 0 || cargando" @click="irAPagina(pagina - 1)">
        Anterior
      </button>
      <span>Página {{ pagina + 1 }} de {{ totalPaginas }} · {{ total }} pedidos</span>
      <button type="button" class="btn btn--borde" :disabled="pagina + 1 >= totalPaginas || cargando" @click="irAPagina(pagina + 1)">
        Siguiente
      </button>
    </div>
    <p v-else-if="total" class="paginas">{{ total }} {{ total === 1 ? 'pedido' : 'pedidos' }}</p>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, consulta } from '@/composables/useAdminApi';
import { moneda, fechaHora, ETIQUETAS_ESTADO, ETIQUETAS_CANAL } from '@/composables/formato';

const LIMITE = 25;

const route = useRoute();
const router = useRouter();

const filtros = reactive({
  q: '',
  estado: String(route.query.estado || ''),
  canal: '',
  cierre: '',
  desde: '',
  hasta: ''
});

const pedidos = ref([]);
const total = ref(0);
const pagina = ref(0);
const cargando = ref(false);
const error = ref('');

const totalPaginas = computed(() => Math.max(1, Math.ceil(total.value / LIMITE)));

const cargar = async () => {
  cargando.value = true;
  error.value = '';

  try {
    const datos = await api(
      `/pedidos${consulta({ ...filtros, limite: LIMITE, desplazamiento: pagina.value * LIMITE })}`
    );

    pedidos.value = datos.pedidos;
    total.value = datos.total;
  } catch (e) {
    error.value = e.message;
  } finally {
    cargando.value = false;
  }
};

const aplicar = () => {
  pagina.value = 0;
  cargar();
};

const limpiar = () => {
  Object.assign(filtros, { q: '', estado: '', canal: '', cierre: '', desde: '', hasta: '' });
  aplicar();
};

const irAPagina = (n) => {
  pagina.value = n;
  cargar();
};

const abrir = (pedido) => router.push(`/admin/pedidos/${pedido.codigo}`);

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

.btn {
  @include boton;

  &--borde {
    @include boton-borde;
  }
}

.filtros {
  @include tarjeta;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
  margin-bottom: 1rem;

  input[type='search'] {
    @include campo;
    flex: 1 1 260px;
    width: auto;
  }

  select,
  input[type='date'] {
    @include campo;
    width: auto;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.8rem;
    color: #666;
  }
}

.tabla-caja {
  @include tarjeta;
  padding: 0;
  overflow-x: auto;
}

.tabla {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 0.7rem 0.9rem;
    border-bottom: 1px solid #f0f0e6;
    text-align: left;
    vertical-align: top;
  }

  th {
    background: $fondo;
    font-size: 0.85rem;
  }

  tbody tr {
    cursor: pointer;

    &:hover {
      background: #fbfbf5;
    }
  }

  small {
    display: block;
    color: #777;
  }

  .num {
    text-align: right;
    white-space: nowrap;
  }

  a {
    color: $verde;
    font-weight: 700;
  }
}

.insignia {
  &--nuevo { @include insignia(#fff3d6, #8a5a00); }
  &--confirmado { @include insignia(#dbeafe, #1e40af); }
  &--entregado { @include insignia(#dcfce7, #166534); }
  &--cancelado { @include insignia(#fee2e2, #991b1b); }
}

.paginas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 1rem;
  color: #666;
}

.vacio {
  padding: 1.5rem;
  color: #777;
}

.error {
  color: $rojo;
}
</style>
