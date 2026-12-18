<template>

  <!-- Loader: visible mientras llega la API (y al aplicar un filtro) -->
  <div v-if="mostrandoLoader" class="transition-banner" aria-hidden="true">
    <video
      class="transition-banner__video"
      :src="transicionSrc"
      :autoplay="!reducirMovimiento"
      :loop="!reducirMovimiento"
      muted
      playsinline
      preload="auto"
    ></video>
  </div>

  <!-- Filtros: recién aparecen cuando terminó la primera carga -->
  <div v-if="!cargandoInicial" class="product-porfolio_filters px-5 aparece">
    <div class="product-porfolio_filters-categories">
      <div class="product-porfolio_search">
        <v-combobox
          ref="buscadorRef"
          v-model="busquedaModel"
          label="Buscar Producto:"
          :items="nombresProductos"
          :custom-filter="filtrarSinTildes"
          :menu-props="{ onClick: alElegirOpcion }"
          autocomplete="off"
          clearable
          hide-no-data
          hide-details
          variant="outlined"
          @keydown.enter="cerrarTecladoMovil"
        >
          <template #prepend-inner>
            <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </template>
        </v-combobox>
      </div>

      <!-- Filtros de categoría: tarjetas cuadradas con imagen -->
      <ul class="cat-list">
        <li v-for="categoria in categorias" :key="categoria">
          <button
            type="button"
            class="cat-tile"
            :class="{ 'cat-tile--active': estaActiva(categoria) }"
            :aria-pressed="estaActiva(categoria)"
            @click="setFilter(categoria)"
          >
            <!-- El marco hace de borde: con la clase activa se pinta el degradado -->
            <span class="cat-tile__frame rounded-lg">
              <img
                v-if="imagenCategoria(categoria)"
                class="cat-tile__img"
                :src="imagenCategoria(categoria)"
                :alt="categoria"
                loading="lazy"
              />
              <span v-else class="cat-tile__fallback" aria-hidden="true">
                {{ emojiCategoria(categoria) }}
              </span>
            </span>
            <span class="cat-tile__label">{{ categoria }}</span>
          </button>
        </li>
      </ul>
    </div>

    <!-- Filtros activos: se quita uno con su X o todos juntos -->
    <div v-if="hayFiltros" class="filtros-activos">
      <span class="filtros-activos__titulo">Filtros:</span>

      <v-chip
        v-for="categoria in categoriasActivas"
        :key="categoria"
        color="#434300"
        size="small"
        closable
        @click:close="quitarCategoria(categoria)"
      >
        {{ categoria }}
      </v-chip>

      <v-chip
        v-if="textoBusqueda"
        color="#434300"
        size="small"
        closable
        @click:close="quitarBusqueda"
      >
        Búsqueda: {{ textoBusqueda }}
      </v-chip>

      <v-chip
        color="#434300"
        size="small"
        variant="outlined"
        @click="limpiarFiltros"
      >
        Quitar todos
      </v-chip>
    </div>
  </div>

  <!-- Grilla: se oculta mientras el loader está activo -->
<div v-if="!mostrandoLoader" class="container aparece" :class="{ 'con-carrito-flotante': carrito.length }">
  <p v-if="!productosFiltrados.length" class="product-porfolio_empty">
    No encontramos productos con esos filtros.
  </p>

  <div class="product-porfolio">
    <div
      v-for="producto in productosVisibles"
      :key="producto.id"
      class="product-porfolio_item"
      :data-categoria="producto.categoria"
    >
      <div class="product-porfolio_item-content">
        <h3 class="product-porfolio_item-title">{{ producto.nombre }}</h3>

        <p>Presentación: {{ producto.presentacion }}</p>

        <div class="product-porfolio_item-content-price">
          <!-- Presentación por unidad -->
          <template v-if="normalizar(producto.presentacion) === 'unidad'">
            <div class="product-porfolio_item-content-price-unit">
              <p>
                Precio por unidad:
                {{ formatearPrecio(producto.precios[2]) }}
              </p>
            </div>
            <div class="product-porfolio_item-content_actions">
              <button class="product-porfolio_item-content_buy my-auto" @click="agregarAlCarrito(producto)">
                Agregar al carrito
              </button>
              <v-number-input v-model="producto.cantidad" :min="1" :step="1" :precision="0" control-variant="split" label="Cantidad de Unidades" :hide-input="false" inset variant="filled"  hide-details/>
            </div>     
          </template>

          <!-- Presentación por 5 unidades -->
          <template v-else-if="normalizar(producto.presentacion) === '5 unidades'">
            <div class="product-porfolio_item-content-price-unit">
              <p>
                Precio por unidad:
                {{ formatearPrecio(producto.precios[3]) }}
              </p>
            </div>
            <div class="product-porfolio_item-content_actions">
              <button class="product-porfolio_item-content_buy my-auto" @click="agregarAlCarrito(producto)">
                Agregar al carrito
              </button>
              <v-number-input v-model="producto.cantidad" :min="5" :step="5" :precision="0" control-variant="split" label="Cantidad (de a 5 unidades)" :hide-input="false" inset variant="filled"  hide-details/>
            </div>  
          </template>

          <!-- Presentación por kilo y medio kilo -->
          <template v-else-if="normalizar(producto.presentacion) === 'kg y 1/2 kg'">
            <div class="product-porfolio_item-content-price-unit">
              <p>
                Precio por medio kilo:
                {{ formatearPrecio(producto.precios[1]) }}
              </p>
            </div>

            <div class="product-porfolio_item-content-price-unit">
              <p>
                Precio por kilo:
                {{ formatearPrecio(producto.precios[0]) }}
              </p>
            </div>
            <div class="product-porfolio_item-content_actions">
                <button class="product-porfolio_item-content_buy my-auto" @click="agregarAlCarrito(producto)">
                  Agregar al carrito
                </button>
              <v-number-input width='200px' v-model="producto.cantidad" :min="0.5" :step="0.5" :precision="1" control-variant="split" label="Cantidad de kilos" :hide-input="false" inset variant="filled"  hide-details/>
            </div>            
          </template>
        </div>

        <!-- Confirmación al agregar al carrito -->
        <v-alert
          v-if="confirmaciones[producto.id]"
          class="product-porfolio_item-alert"
          v-model="confirmaciones[producto.id]"
          title="¡Agregado!"
          text="El producto se agregó al carrito."
          type="success"
          variant="tonal"
          density="compact"
          closable
        />

      </div>
    </div>
  </div>

  <!-- Paginación con botón "Ver más" -->
  <div v-if="hayMas" class="product-porfolio_more">
    <button class="product-porfolio_item-content_buy" @click="verMas">
      Ver más productos ({{ productosFiltrados.length - visibles }} restantes)
    </button>
  </div>

  <!-- Fecha de la última actualización de precios (la escribe la GitHub Action) -->
  <p v-if="fechaActualizacion" class="product-porfolio_updated">
    Precios actualizados al {{ fechaActualizacion }}
  </p>
  </div>

  <!-- Carrito flotante: cuántos productos hay y acceso directo a finalizar la compra -->
  <Transition name="carrito-flotante">
    <div v-if="carrito.length && !mostrandoLoader" class="carrito-flotante">
      <div v-if="previewAbierta" class="carrito-flotante__panel">
        <ul class="carrito-flotante__lista">
          <li v-for="item in carrito" :key="item.id">
            <span class="carrito-flotante__nombre">{{ item.nombre }}</span>
            <span class="carrito-flotante__cant">{{ textoCantidad(item) }}</span>
          </li>
        </ul>
      </div>

      <div class="carrito-flotante__barra">
        <button
          type="button"
          class="carrito-flotante__resumen"
          :aria-expanded="previewAbierta"
          @click="previewAbierta = !previewAbierta"
        >
          <span class="carrito-flotante__icono">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
            </svg>
            <span class="carrito-flotante__badge">{{ carrito.length }}</span>
          </span>
          <span class="carrito-flotante__texto">
            {{ carrito.length === 1 ? '1 producto' : `${carrito.length} productos` }}
          </span>
        </button>

        <button type="button" class="carrito-flotante__cta" @click="irAlCarrito">
          Finalizar compra
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { iniciarTourCatalogo } from '@/composables/useTour';

import mix from '@/assets/categories/mix.webp';
import especies from '@/assets/categories/especies.webp';
import frutasSecas from '@/assets/categories/frutas_secas.avif';
import frutosSecos from '@/assets/categories/frutos_secos.jpeg';
import yerba from '@/assets/categories/yerba.jpeg';
import aceites from '@/assets/categories/oliva.jpeg';
import semillas from '@/assets/categories/semillas.webp';
import legumbres from '@/assets/categories/Legumbres.jpg';
import harinas from '@/assets/categories/harinas.jpeg';
import alunexa from '@/assets/categories/alunexa.webp';
import varios from '@/assets/categories/varios.webp';
import naturalPop from '@/assets/categories/natural_pop.jpeg';
import maniKing from '@/assets/categories/mani_king.jpeg';
import barritas from '@/assets/categories/barrita.avif';
import sinTacc from '@/assets/categories/sin_tacc.jpeg';
import transicionSrc from '@/assets/transition/download.mp4';

const route = useRoute();
const router = useRouter();

// API de FC Nuts Market. En desarrollo usá el proxy de Vite ('/fcnuts/api/catalogo').
const API_URL =
  import.meta.env.VITE_CATALOGO_URL ||
  (import.meta.env.DEV ? '/fcnuts/api/catalogo' : '/catalogo.json');

// Recargos sobre el precio de la API.
const RECARGO_KILO_Y_UNIDAD = 1.4; // +40% (precio por kilo y por unidad)
const RECARGO_MEDIO_KILO = 1.5;    // +50% (precio por medio kilo)

// Productos y carrito.
const productos = ref([]);
const carrito = ref(
  JSON.parse(localStorage.getItem('carrito') || '[]')
);

const busqueda = ref('');
const categoriasActivas = ref([]);   // varios filtros a la vez

// Paginación: cantidad de productos visibles, sube de a POR_PAGINA.
const POR_PAGINA = 24;
const visibles = ref(POR_PAGINA);

// Confirmaciones de "agregado al carrito", una por producto.
const confirmaciones = ref({});
const temporizadoresConfirmacion = {};
const TIEMPO_CONFIRMACION = 3000;

const nombresProductos = computed(() =>
  productos.value.map((producto) => producto.nombre)
);

// El combobox puede devolver null (al borrar): el filtro siempre trabaja con texto.
const busquedaModel = computed({
  get: () => busqueda.value,
  set: (valor) => {
    busqueda.value = typeof valor === 'string' ? valor : '';
  }
});

const textoBusqueda = computed(() => busqueda.value.trim());

// Limpia comillas y barras invertidas sobrantes.
const limpiarTexto = (valor) => {
  if (valor == null) return '';

  return String(valor)
    .replace(/\\/g, '')
    .replace(/^"+|"+$/g, '')
    .trim();
};

// Normaliza texto para las comparaciones.
const normalizar = (valor) =>
  limpiarTexto(valor).toLowerCase();

// Igual que normalizar, pero además ignora tildes.
const claveCategoria = (valor) =>
  normalizar(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Filtro del autocompletar: ignora mayúsculas y tildes.
const filtrarSinTildes = (valor, consulta) =>
  claveCategoria(valor).includes(claveCategoria(consulta));

// Imágenes de los filtros, indexadas por el nombre de la categoría
// (en minúsculas y sin tildes). Las que no figuran acá muestran un emoji.
const IMAGENES_CATEGORIA = {
  'mix\'s': mix,
  'frutos secos': frutosSecos,
  'sin tacc': sinTacc,
  'suplementos': alunexa,
  'semillas': semillas,
  'especias': especies,
  'yerbas': yerba,
  'aceites de oliva': aceites,
  'harinas y avena': harinas,
  'barritas de cereal': barritas,
  'frutas desecadas': frutasSecas,
  'legumbres': legumbres,
  'premezclas': naturalPop,
  'pasta de mani': maniKing,
  'almacen natural': varios
};

const EMOJIS_CATEGORIA = {
  "mix's": '🥣',
  'especias': '🌶️',
  'almacen natural': '✨'
};

const imagenCategoria = (categoria) =>
  IMAGENES_CATEGORIA[claveCategoria(categoria)] || null;

const emojiCategoria = (categoria) =>
  EMOJIS_CATEGORIA[claveCategoria(categoria)] || '🌿';

// ---------- Categorías propias ----------
const CATEGORIA_MIX = "Mix's";
const CATEGORIA_SIN_TACC = 'Sin TACC';
const CATEGORIA_BARRITAS = 'Barritas de Cereal';

// Las barritas se venden de a PACK_BARRITAS unidades.
const PACK_BARRITAS = 5;

// Orden de los filtros. Las que no figuran acá van al final.
const ORDEN_CATEGORIAS = [
  CATEGORIA_MIX,
  'Frutos Secos',
  CATEGORIA_SIN_TACC,
  'Suplementos',
  'Semillas',
  'Harinas y Avena',
  CATEGORIA_BARRITAS,
  'Especias',
  'Frutas Desecadas',
  'Legumbres',
  'Premezclas',
  'Pasta de Maní',
  'Almacén Natural'
];

// 1) Categoría principal según la categoría que trae la API
//    (se compara en minúsculas y sin tildes; gana la primera regla que coincide).
const REGLAS_CATEGORIA_API = [
  { patron: /barrita|granix/, categoria: CATEGORIA_BARRITAS },
  { patron: /laborator|xantana|alunexa|suplement/, categoria: 'Suplementos' },
  { patron: /gluten|tacc/, categoria: CATEGORIA_SIN_TACC },
  { patron: /fruto/, categoria: 'Frutos Secos' },
  { patron: /desecad|deshidrat/, categoria: 'Frutas Desecadas' },
  { patron: /semilla/, categoria: 'Semillas' },
  { patron: /harina|avena|cereal/, categoria: 'Harinas y Avena' },
  { patron: /especia|condimento/, categoria: 'Especias' },
  { patron: /legumbre/, categoria: 'Legumbres' },
  { patron: /premezcla|natural pop|keto/, categoria: 'Premezclas' },
  { patron: /mani/, categoria: 'Pasta de Maní' },
  { patron: /vari|almacen/, categoria: 'Almacén Natural' }
];

// 2) Respaldo: si la categoría de la API no coincide con nada, se intenta
//    por el nombre del producto.
const REGLAS_NOMBRE_RESPALDO = [
  { patron: /barrita/, categoria: CATEGORIA_BARRITAS },
  { patron: /harina|avena/, categoria: 'Harinas y Avena' },
  { patron: /pimienta|laurel|nuez moscada|condimento|oregano|pimenton|comino|curcuma|canela/, categoria: 'Especias' },
  { patron: /almendra|nuez|nueces|castana|avellana|pistacho|caju/, categoria: 'Frutos Secos' },
  { patron: /semilla|chia|quinoa|lino|girasol|zapallo|sesamo|amapola/, categoria: 'Semillas' },
  { patron: /lenteja|garbanzo|poroto|arveja|soja/, categoria: 'Legumbres' },
  { patron: /higo|anana|pasas|ciruela|damasco|arandano|datil|banana/, categoria: 'Frutas Desecadas' }
];

// 3) Extras: si el título coincide, el producto además aparece en esa categoría.
const REGLAS_EXTRA_NOMBRE = [
  { patron: /natural pop|keto/, categoria: 'Premezclas' },
  { patron: /alunexa|xantana|laborator/, categoria: 'Suplementos' },
  { patron: /barrita/, categoria: CATEGORIA_BARRITAS },
  { patron: /mani king|pasta de mani/, categoria: 'Pasta de Maní' },
  { patron: /\bmix(es|'s)?\b/, categoria: CATEGORIA_MIX },
  { patron: /sin\s*tacc/, categoria: CATEGORIA_SIN_TACC }
];

const calcularCategorias = (p) => {
  const categoriaApi = limpiarTexto(p.categoria);
  const claveApi = claveCategoria(categoriaApi);
  const nombre = claveCategoria(p.nombre);

  // "Fuera de catálogo" se deja tal cual para poder descartarlo al cargar.
  if (claveApi === 'fuera de catalogo') {
    return { principal: categoriaApi, todas: [categoriaApi] };
  }

  const buscar = (reglas, texto) =>
    reglas.find(({ patron }) => patron.test(texto))?.categoria;

  let principal =
    buscar(REGLAS_CATEGORIA_API, claveApi) ||
    buscar(REGLAS_NOMBRE_RESPALDO, nombre) ||
    categoriaApi;

  // En "Barritas de Cereal" solo entra lo que dice "barrita" en el nombre
  // (almohaditas y demás no). Lo que sobra se reubica por nombre o va a Almacén Natural.
  if (principal === CATEGORIA_BARRITAS && !/barrita/.test(nombre)) {
    principal =
      buscar(REGLAS_NOMBRE_RESPALDO, nombre) || 'Almacén Natural';
  }

  const lista = [principal];

  REGLAS_EXTRA_NOMBRE.forEach(({ patron, categoria }) => {
    if (patron.test(nombre)) lista.push(categoria);
  });

  return { principal, todas: [...new Set(lista.filter(Boolean))] };
};

// Comprueba si un producto se vende por kilo.
const esPorKilo = (producto) =>
  normalizar(producto.presentacion) === 'kg y 1/2 kg';

// Comprueba si un producto se vende en packs de 5 unidades.
const esPack5 = (producto) =>
  normalizar(producto.presentacion) === '5 unidades';

// Comprueba si un producto está en la categoría "fuera de catálogo".
// Ignora mayúsculas y tildes ("Fuera de catálogo" también coincide).
const esFueraDeCatalogo = (producto) =>
  claveCategoria(producto.categoria) === 'fuera de catalogo';

// Categorías dinámicas: salen de los productos cargados desde la API,
// en el orden en que aparecen y sin repetirse. Como los productos
// "fuera de catálogo" ya se descartan al cargar, esa categoría no aparece.
const categorias = computed(() => {
  const unicas = new Map();

  productos.value.forEach((producto) => {
    producto.categorias.forEach((categoria) => {
      const clave = claveCategoria(categoria);

      if (clave && !unicas.has(clave)) {
        unicas.set(clave, categoria);
      }
    });
  });

  const posicion = (categoria) => {
    const i = ORDEN_CATEGORIAS.findIndex(
      (orden) => claveCategoria(orden) === claveCategoria(categoria)
    );
    return i === -1 ? ORDEN_CATEGORIAS.length : i;
  };

  return [...unicas.values()].sort((a, b) => posicion(a) - posicion(b));
});

// Formatea los precios en pesos argentinos.
const formatearPrecio = (valor) => {
  const precio = limpiarTexto(valor);

  if (precio === '') {
    return 'Sin precio';
  }

  const numero = Number(precio);

  if (!Number.isFinite(numero)) {
    return 'Sin precio';
  }

  return numero.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2
  });
};

// Un producto sin precio es un producto sin stock (o con precio 0): entra en el
// mapping, pero no se muestra en el catálogo.
const tienePrecio = (producto) =>
  producto.precios.some((precio) => precio !== '');

// Filtra los productos por búsqueda y categoría.
const productosFiltrados = computed(() => {
  return productos.value.filter((producto) => {
    if (!tienePrecio(producto)) return false;

    const coincideBusqueda = claveCategoria(producto.nombre).includes(
      claveCategoria(busqueda.value || '')
    );

    // Con varias categorías elegidas entra el producto que esté en cualquiera de ellas.
    // (Para exigir que cumpla todas, cambiar "some" por "every" en la línea de abajo.)
    const coincideCategoria =
      !categoriasActivas.value.length ||
      categoriasActivas.value.some((activa) =>
        producto.categorias.some(
          (cat) => claveCategoria(cat) === claveCategoria(activa)
        )
      );

    return coincideBusqueda && coincideCategoria;
  });
});

// Solo se dibujan los primeros "visibles" productos.
const productosVisibles = computed(() =>
  productosFiltrados.value.slice(0, visibles.value)
);

const hayMas = computed(() =>
  visibles.value < productosFiltrados.value.length
);

const verMas = () => {
  visibles.value += POR_PAGINA;
};

// Al cambiar el filtro o la búsqueda, vuelve al tamaño inicial.
watch([categoriasActivas, busqueda], () => {
  visibles.value = POR_PAGINA;
});

// ---------- Loader (video) ----------
const MIN_LOADER_MS = 600; // mínimo visible al filtrar, para que no parpadee. Con 0 se corta al instante.

const reducirMovimiento =
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const cargandoInicial = ref(true);   // hasta que llega la API
const cargandoFiltro = ref(false);   // al cambiar de categoría
const mostrandoLoader = computed(
  () => cargandoInicial.value || cargandoFiltro.value
);

const pausa = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let tokenFiltro = 0;

// Muestra el loader, aplica el cambio y lo corta cuando la grilla
// ya se renderizó (y pasó el tiempo mínimo).
const conLoaderFiltro = async (cambio) => {
  const token = ++tokenFiltro;

  cargandoFiltro.value = true;
  cambio();

  await Promise.all([nextTick(), pausa(MIN_LOADER_MS)]);

  // Si el usuario cambió de filtro mientras tanto, manda el último.
  if (token === tokenFiltro) cargandoFiltro.value = false;
};

const estaActiva = (categoria) =>
  categoriasActivas.value.some(
    (activa) => claveCategoria(activa) === claveCategoria(categoria)
  );

const hayFiltros = computed(
  () => categoriasActivas.value.length > 0 || textoBusqueda.value !== ''
);

// Suma o quita una categoría de los filtros activos.
const setFilter = (categoria) =>
  conLoaderFiltro(() => {
    categoriasActivas.value = estaActiva(categoria)
      ? categoriasActivas.value.filter(
          (activa) => claveCategoria(activa) !== claveCategoria(categoria)
        )
      : [...categoriasActivas.value, categoria];
  });

const quitarCategoria = (categoria) => setFilter(categoria);

const quitarBusqueda = () => {
  busqueda.value = '';
};

const limpiarFiltros = () =>
  conLoaderFiltro(() => {
    categoriasActivas.value = [];
    busqueda.value = '';
  });

// ---------- Buscador en mobile ----------
// Al terminar de buscar (Enter o elegir una opción) se baja el teclado.
// Mientras se escribe no se toca nada, para que las opciones sigan visibles.
const buscadorRef = ref(null);

const esTactil = () =>
  window.matchMedia?.('(pointer: coarse)').matches ?? false;

const cerrarTecladoMovil = () => {
  if (!esTactil()) return;

  // Se espera un tick para que el combobox termine de seleccionar la opción.
  setTimeout(() => {
    buscadorRef.value?.$el?.querySelector('input')?.blur();
  }, 0);
};

const alElegirOpcion = () => cerrarTecladoMovil();

// El teclado de celular muestra "Buscar" en vez de "Enter".
watch(buscadorRef, (componente) => {
  componente?.$el
    ?.querySelector('input')
    ?.setAttribute('enterkeyhint', 'search');
});

// Si la URL trae ?categoria=..., activa ese filtro (por ejemplo, al venir
// desde el slider de la home). Compara contra las categorías reales de la
// API; si no existe, no filtra y muestra todo.
const aplicarCategoriaDesdeURL = () => {
  const pedida = route.query.categoria;

  if (!pedida) return;

  const encontrada = categorias.value.find(
    (cat) => claveCategoria(cat) === claveCategoria(pedida)
  );

  categoriasActivas.value = encontrada ? [encontrada] : [];
};

// Si ya estás en el catálogo y la URL cambia, vuelve a aplicar el filtro.
watch(
  () => route.query.categoria,
  () => conLoaderFiltro(aplicarCategoriaDesdeURL)
);

// Convierte un producto de la API al formato que usa el template:
//  - porKg true  -> presentacion "kg y 1/2 kg": precios[0] = kilo (+40%),
//                   precios[1] = medio kilo (+50%)
//  - porKg false -> presentacion "unidad":       precios[2] = unidad (+40%)
// Sin stock o precio 0 -> precios vacíos, así el template muestra "Sin precio".
const mapearProducto = (p) => {
  const precio = Number(p.precio) || 0;
  const disponible = p.stock !== false && precio > 0;
  const fraccion = Number(p.fraccion) || 0.5;
  const { principal, todas } = calcularCategorias(p);
  const esPack = !p.porKg && todas.includes(CATEGORIA_BARRITAS);

  const precioKilo = Math.round(precio * RECARGO_KILO_Y_UNIDAD);
  const precioMedioKilo = Math.round(precio * fraccion * RECARGO_MEDIO_KILO);
  const precioUnidad = Math.round(precio * RECARGO_KILO_Y_UNIDAD);

  return {
    id: limpiarTexto(p.id),
    codigo: limpiarTexto(p.codigo),
    nombre: limpiarTexto(p.nombre),
    categoria: principal,
    categorias: todas,
    presentacion: p.porKg ? 'kg y 1/2 kg' : esPack ? '5 unidades' : 'unidad',
    imagen: p.imagen ? `https://fcnutsmarket.com.ar${p.imagen}` : null,
    stock: p.stock !== false,
    sinTacc: !!p.sinTacc,
    cantidad: p.porKg ? fraccion : esPack ? PACK_BARRITAS : Number(p.minimo) || 1,
    precios: p.porKg
      ? [
          disponible ? String(precioKilo) : '',
          disponible ? String(precioMedioKilo) : '',
          '',
          ''
        ]
      : esPack
        ? ['', '', '', disponible ? String(precioUnidad) : '']
        : ['', '', disponible ? String(precioUnidad) : '', '']
  };
};

// Carga productos desde la API.
const cargarProductos = async () => {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const data = await response.json();

    productos.value = data
      .map(mapearProducto)
      .filter((producto) => producto.id && !esFueraDeCatalogo(producto));

    console.log('Productos cargados:', productos.value.length);
  } catch (error) {
    console.error('Error al cargar los productos:', error);
  }
};

// ---------- Fecha de la última actualización (la escribe la GitHub Action) ----------
const fechaActualizacion = ref('');

// dd/mm/yyyy hh:mm en hora de Argentina, sin importar la zona del visitante.
const formatearFechaHora = (iso) => {
  const fecha = new Date(iso);

  if (Number.isNaN(fecha.getTime())) return '';

  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(fecha);

  const parte = (tipo) => partes.find((p) => p.type === tipo)?.value;

  return `${parte('day')}/${parte('month')}/${parte('year')} ${parte('hour')}:${parte('minute')}`;
};

const cargarFechaActualizacion = async () => {
  try {
    const respuesta = await fetch('/catalogo-meta.json', { cache: 'no-cache' });

    if (!respuesta.ok) return;

    fechaActualizacion.value = formatearFechaHora((await respuesta.json()).actualizado);
  } catch {
    // Sin archivo o sin red: la leyenda simplemente no se muestra.
  }
};

// Guarda el carrito en localStorage.
const guardarCarritoEnStorage = () => {
  localStorage.setItem('carrito', JSON.stringify(carrito.value));
  
};

// Muestra la confirmación en la card del producto y la oculta sola.
// Si se vuelve a agregar antes de que se cierre, reinicia el tiempo.
const mostrarConfirmacion = (id) => {
  confirmaciones.value[id] = true;

  clearTimeout(temporizadoresConfirmacion[id]);

  temporizadoresConfirmacion[id] = setTimeout(() => {
    confirmaciones.value[id] = false;
  }, TIEMPO_CONFIRMACION);
};

// Agrega un producto al carrito.
// Para productos por kilo, utiliza la cantidad seleccionada.
const agregarAlCarrito = (producto) => {
  // Se guarda el scroll por si algo externo (router, re-render) lo manda arriba.
  const scrollAntes = window.scrollY;

  // Siempre múltiplo de 5 en las barritas, aunque se escriba otro número a mano.
  const cantidadAgregar = esPorKilo(producto)
    ? Math.max(0.5, Number(producto.cantidad) || 0.5)
    : esPack5(producto)
      ? Math.max(1, Math.round((Number(producto.cantidad) || PACK_BARRITAS) / PACK_BARRITAS)) * PACK_BARRITAS
      : Math.max(1, Math.floor(Number(producto.cantidad)) || 1);

  const existe = carrito.value.find(
    (item) => item.id === producto.id
  );

  if (existe) {
    existe.cantidad = Number(
      (Number(existe.cantidad) + cantidadAgregar).toFixed(2)
    );
  } else {
    carrito.value.push({
      ...producto,
      precios: [...producto.precios],
      cantidad: cantidadAgregar
    });
  }

  guardarCarritoEnStorage();
  mostrarConfirmacion(producto.id);

  requestAnimationFrame(() => {
    if (Math.abs(window.scrollY - scrollAntes) > 50) {
      window.scrollTo({ top: scrollAntes });
    }
  });
};

// Elimina un producto del carrito.
const eliminarDelCarrito = (id) => {
  carrito.value = carrito.value.filter(
    (item) => item.id !== id
  );

  guardarCarritoEnStorage();
};

// Modifica la cantidad en el carrito.
// Para productos por kilo, suma o resta 0.5 kg.
const modificarCantidad = ({ id, cambio }) => {
  const item = carrito.value.find(
    (producto) => producto.id === id
  );

  if (!item) return;

  const incremento = esPorKilo(item) ? 0.5 : esPack5(item) ? PACK_BARRITAS : 1;

  item.cantidad = Number(
    (Number(item.cantidad) + cambio * incremento).toFixed(2)
  );

  if (item.cantidad <= 0) {
    eliminarDelCarrito(id);
  } else {
    guardarCarritoEnStorage();
  }
};

// Persiste los cambios del carrito.
watch(
  carrito,
  (nuevoCarrito) => {
    localStorage.setItem('carrito', JSON.stringify(nuevoCarrito));
  },
  { deep: true }
);

// ---------- Carrito flotante ----------
const previewAbierta = ref(false);

// Ruta de la página del carrito: se busca entre las rutas del router.
const rutaCarrito = computed(() => {
  const ruta = router
    .getRoutes()
    .find((r) => /carrito|cart/i.test(`${String(r.name ?? '')} ${r.path}`));

  return ruta?.path || '/carrito';
});

const irAlCarrito = () => router.push(rutaCarrito.value);

const textoCantidad = (item) =>
  esPorKilo(item) ? `${item.cantidad} kg` : `${item.cantidad} un.`;

// Tour de bienvenida: durante el paso "Agregar" suma al carrito
// el primer producto visible, para que el carrito no quede vacío.
let tourActivo = null;

const agregarProductoEjemplo = () => {
  const primerProducto = productosVisibles.value[0];

  if (primerProducto) {
    agregarAlCarrito(primerProducto);
  }
};

// Carga los productos al montar el componente, aplica el filtro de
// categoría si viene en la URL y, si es la primera visita, muestra el tour.
onMounted(async () => {
  await Promise.all([cargarProductos(), cargarFechaActualizacion()]);
  aplicarCategoriaDesdeURL();

  // Productos listos: se corta el video y se muestra el catálogo completo.
  cargandoInicial.value = false;
  await nextTick();

  tourActivo = iniciarTourCatalogo({
    router,
    agregarEjemplo: agregarProductoEjemplo
  });
});

// Si se sale de la página con el tour abierto, se cierra.
onBeforeUnmount(() => {
  if (tourActivo?.isActive()) {
    tourActivo.destroy();
  }
});
</script>

<style lang="scss" scoped>
// Tipografía de marca: League Spartan en todo el catálogo.
// Los componentes de Vuetify traen su propia fuente, por eso se la hacemos heredar.
.product-porfolio,
.product-porfolio_filters,
.product-porfolio_more,
.product-porfolio_updated {
  font-family: 'League Spartan', sans-serif;

  button {
    font-family: inherit;
  }

  :deep(.v-field),
  :deep(.v-label),
  :deep(.v-field__input),
  :deep(.v-chip),
  :deep(.v-alert),
  :deep(.v-btn),
  :deep(.v-number-input),
  :deep(input) {
    font-family: inherit;
  }
}

.search-icon {
  color: #6b7a45;
  margin-right: 0.25rem;
}

// Filtros activos: chips a su tamaño, en fila y con salto de línea.
.filtros-activos {
  display: flex;
  flex-flow: row wrap;
  align-items: center;
  gap: 0.5rem;

  &__titulo {
    font-size: 0.85rem;
    font-weight: 600;
    color: #6b7a45;
  }
}

.product-porfolio_empty {
  margin: 0;
  padding: 2rem 1rem 0;
  text-align: center;
  font-family: 'League Spartan', sans-serif;
  color: #6b7a45;
}

// Deja lugar al final para que el botón flotante no tape el último contenido.
.con-carrito-flotante {
  padding-bottom: 5rem;
}

// Carrito flotante (abajo a la derecha; en celular ocupa el ancho).
.carrito-flotante {
  position: fixed;
  right: 1rem;
  bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
  z-index: 1500;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.5rem;
  width: min(360px, calc(100vw - 2rem));
  font-family: 'League Spartan', sans-serif;

  &__panel {
    max-height: 40vh;
    overflow-y: auto;
    padding: 0.75rem 1rem;
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
  }

  &__lista {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;

    li {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      font-size: 0.9rem;
      color: #292900;
    }
  }

  &__nombre {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__cant {
    flex: 0 0 auto;
    font-weight: 600;
    color: #434300;
  }

  &__barra {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.5rem 0.5rem 0.5rem 1rem;
    background: #434300;
    color: #fff;
    border-radius: 999px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
  }

  &__resumen {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0;
    background: none;
    border: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  &__icono {
    position: relative;
    display: inline-flex;
  }

  &__badge {
    position: absolute;
    top: -8px;
    right: -10px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: #FAAE51;
    color: #292900;
    font-size: 0.72rem;
    font-weight: 700;
    line-height: 18px;
    text-align: center;
  }

  &__texto {
    font-size: 0.9rem;
  }

  &__cta {
    padding: 0.55rem 1rem;
    border: 0;
    border-radius: 999px;
    background: #FAAE51;
    color: #292900;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;

    &:hover,
    &:focus-visible {
      background: #ffc176;
    }
  }
}

.carrito-flotante-enter-active,
.carrito-flotante-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.carrito-flotante-enter-from,
.carrito-flotante-leave-to {
  opacity: 0;
  transform: translateY(1rem);
}

// Loader. El contenedor ocupa toda la pantalla (así el footer no sube)
// y el video, con el mismo tamaño de antes, queda centrado y sin fondo negro.
// Para cambiar el tamaño del video, ajustá --alto-video.
.transition-banner {
  --alto-video: 20vh;

  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100vh;
  overflow: hidden;

  &__video {
    display: block;
    max-width: 100%;
    height: var(--alto-video);
    object-fit: contain;
  }
}

// El catálogo aparece con un fade corto al cortarse el loader.
.aparece {
  animation: aparecer 0.4s ease;
}

@keyframes aparecer {
  from { opacity: 0; }
  to   { opacity: 1; }
}

.product-porfolio {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  padding: 1rem;

  &_item {
    position: relative;
    padding-inline: 1.5rem;
    padding-block: 1rem;
    box-shadow: 0 0px 8px 2px rgba(0, 0, 0, 0.1);
    border-radius: 5px;
    min-width: 0;

    // Título de la card: Six Caps es muy angosta y de un solo peso,
    // así que va grande, con espaciado y sin negrita.
    &-title {
      font-family: 'Six Caps', sans-serif;
      font-weight: 400;
      font-size: clamp(1.7rem, 1.4rem + 1.5vw, 2.2rem);
      letter-spacing: 0.06em;
      line-height: 1.1;
      color: #3f5712;
      margin: 0;
      text-wrap: balance;
      overflow-wrap: anywhere;
    }

    // Confirmación flotante dentro de la card: no afecta la altura de la fila.
    &-alert {
      position: absolute;
      top: 0.75rem;
      left: 0.75rem;
      right: 0.75rem;
      z-index: 2;
      background-color: #fff;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    &-content {
      display: flex;
      flex-direction: column;
      height: 100%;
      gap: 0.5rem;

      &-price {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;

        &-unit {
          p {
            margin: 0;
          }
        }
      }

      &_actions {
        display: flex;
        flex-flow: row nowrap;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        margin-top: auto;
        padding-top: 1rem;
        @media (max-width: 1024px) {
          flex-flow: column-reverse nowrap;
        }
      }

      &_buy {
        border-radius: 5px;
        background-color: #434300;
        color: #fff;
        padding: 0.5rem 1rem;
        cursor: pointer;
      }
    }
  }

  &_more {
    display: flex;
    justify-content: center;
    padding: 0.5rem 1rem 2.5rem;
  }

  &_updated {
    margin: 0;
    padding: 0 1rem 2rem;
    text-align: center;
    font-size: 0.85rem;
    color: #6b7a45;
  }

  &_filters {
    width: 100%;
    display: flex;
    flex-flow: column nowrap;
    gap: 1rem;
    padding: 1rem;
    &-categories {
      display: flex;
      flex-flow: row nowrap;
      gap: 1rem;
      @media (min-width: 1025px) {
        align-items: center;   // buscador centrado frente a las tarjetas de categoría
      }
      @media (max-width: 1024px) {
        flex-flow: column nowrap;
      }
      
    }
    .product-porfolio_search {
      width: 100%;
      max-width: 400px;
      margin-inline: auto;
    }
  }
}

// ---------- Filtros de categoría (mobile first) ----------
.cat-list {
  --tile: 76px;                 // lado del cuadrado en celular
  --borde: 3px;                 // grosor del borde degradado

  list-style: none;
  display: flex;
  flex-flow: row nowrap;
  gap: 0.75rem;
  flex: 1;
  min-width: 0;                 // permite que el scroll horizontal ocurra dentro del flex
  margin: 0;
  padding: 0.5rem 0.25rem 0.75rem;
  overflow-x: auto;
  scroll-snap-type: x proximity;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;

  li {
    flex: 0 0 auto;
    scroll-snap-align: start;
    height: fit-content;
  }

  @media (min-width: 600px) {
    --tile: 92px;
    gap: 1rem;
  }
}

.cat-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  width: calc(var(--tile) + var(--borde) * 2);
  padding: 0;
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  // El marco ocupa siempre el mismo espacio (activo o no),
  // así el layout no salta al elegir una categoría.
  &__frame {
    display: block;
    width: calc(var(--tile) + var(--borde) * 2);
    height: calc(var(--tile) + var(--borde) * 2);
    padding: var(--borde);
    background: rgba(0, 0, 0, 0.08);
    box-sizing: border-box;
    overflow: hidden;
    transition: background 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
  }

  &__img,
  &__fallback {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 5px;         // radio del lg (8px) menos el grosor del borde
  }

  &__img {
    object-fit: cover;
  }

  &__fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.9rem;
    background: #f3efe2;
  }

  &__label {
    width: 100%;
    font-size: 0.74rem;
    font-weight: 500;
    line-height: 1.15;
    text-align: center;
    color: #6b7a45;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    transition: color 0.25s ease;
  }

  // Categoría activa: borde degradado cuadrado
  &--active &__frame {
    background: linear-gradient(135deg, #485f19, #FAAE51);
    transform: scale(1.05);
    box-shadow: 0 4px 10px rgba(72, 95, 25, 0.3);
  }

  &--active &__label {
    color: #485f19;
    font-weight: 700;
  }

  &:focus-visible &__frame {
    outline: 2px solid #485f19;
    outline-offset: 2px;
  }
}

.product-carrito {
  grid-column: 1 / -1;
  margin-top: 1rem;
  padding: 1.5rem;
  border-radius: 5px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);

  &_item {
    padding: 1rem 0;
    border-bottom: 1px solid #ddd;
  }

  &_actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.5rem;

    button {
      border: 1px solid #434300;
      border-radius: 5px;
      padding: 0.35rem 0.75rem;
      cursor: pointer;
    }
  }
}

@media (max-width: 1024px) {
  .product-porfolio {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .product-porfolio {
    grid-template-columns: 1fr;
  }
}
</style>

<!-- Estilos globales (sin scoped): el tour se dibuja fuera del componente
     y se usa tanto en el catálogo como en el carrito. -->
<style lang="scss">
.driver-popover.tour-pasionaria {
  .driver-popover-title {
    color: #292900;
  }

  .driver-popover-footer button {
    background-color: #434300;
    color: #fff;
    text-shadow: none;
    border: 1px solid #434300;
    border-radius: 5px;

    &:hover,
    &:focus {
      background-color: #777700;
      border-color: #777700;
      color: #fff;
    }

    // Botón "Omitir" del mensaje de bienvenida.
    &.tour-omitir {
      background-color: #fff;
      color: #434300;

      &:hover,
      &:focus {
        background-color: #f7f7ef;
        border-color: #434300;
        color: #434300;
      }
    }
  }
}
.container {
  width: 100%;
  padding-right: 0.75rem; /* 12px, igual que Bootstrap */
  padding-left: 0.75rem;  /* 12px, igual que Bootstrap */
  margin-right: auto;
  margin-left: auto;
}

@media (min-width: 576px) {
  .container {
    max-width: 540px;
  }
}

@media (min-width: 768px) {
  .container {
    max-width: 720px;
  }
}

@media (min-width: 992px) {
  .container {
    max-width: 960px;
  }
}

@media (min-width: 1200px) {
  .container {
    max-width: 1140px;
  }
}

@media (min-width: 1400px) {
  .container {
    max-width: 1320px;
  }
}
</style>