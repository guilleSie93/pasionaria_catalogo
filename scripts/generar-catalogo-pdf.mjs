// Genera un PDF del catálogo completo, para usar en local.
//
//   npm i -D puppeteer sharp
//   node scripts/generar-catalogo-pdf.mjs
//
// Qué hace:
//  1. Baja el catálogo de la API (si falla, usa public/catalogo.json).
//  2. Clasifica y calcula precios igual que el sitio (Catalogo.vue).
//  3. Arma un PDF con índice de categorías clickeable, un botón
//     "Pedir por WhatsApp" por producto y marcadores laterales.
//
// Opciones:  --sin-imagenes   genera el PDF sin fotos (más liviano y rápido)
//            --salida=ruta.pdf

import { readFile, writeFile, mkdir, access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import sharp from 'sharp';

// ---------- Configuración ----------
const TELEFONO = '5493416919142';              // +54 9 3416 91-9142
const NOMBRE_NEGOCIO = 'Pasionaria';
const API_URL = 'https://fcnutsmarket.com.ar/api/catalogo';
const IMAGENES_BASE = process.env.CATALOGO_IMG_BASE || 'https://fcnutsmarket.com.ar';

// Mismos recargos que el sitio.
const RECARGO_KILO_Y_UNIDAD = 1.4;
const RECARGO_MEDIO_KILO = 1.5;
const PACK_BARRITAS = 5;

const ARGS = process.argv.slice(2);
const SIN_IMAGENES = ARGS.includes('--sin-imagenes');
const ARG_SALIDA = ARGS.find((a) => a.startsWith('--salida='))?.split('=')[1];

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JSON_LOCAL = path.join(RAIZ, 'public', 'catalogo.json');
const JSON_META = path.join(RAIZ, 'public', 'catalogo-meta.json'); // lo escribe la GitHub Action
const LOGO = path.join(RAIZ, 'src', 'assets', 'pasionaria.png');
const CACHE = path.join(RAIZ, '.cache-catalogo-pdf');
const SALIDA = path.resolve(ARG_SALIDA || path.join(RAIZ, 'catalogo-pasionaria.pdf'));

// ---------- Texto y categorías (copia de Catalogo.vue) ----------
const limpiarTexto = (valor) => {
  if (valor == null) return '';
  return String(valor).replace(/\\/g, '').replace(/^"+|"+$/g, '').trim();
};
const normalizar = (valor) => limpiarTexto(valor).toLowerCase();
const clave = (valor) =>
  normalizar(valor).normalize('NFD').replace(/[̀-ͯ]/g, '');

const CATEGORIA_MIX = "Mix's";
const CATEGORIA_SIN_TACC = 'Sin TACC';
const CATEGORIA_BARRITAS = 'Barritas de Cereal';

const ORDEN_CATEGORIAS = [
  CATEGORIA_MIX, 'Frutos Secos', CATEGORIA_SIN_TACC, 'Suplementos', 'Semillas',
  'Harinas y Avena', CATEGORIA_BARRITAS, 'Especias', 'Frutas Desecadas',
  'Legumbres', 'Premezclas', 'Pasta de Maní', 'Almacén Natural'
];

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

const REGLAS_NOMBRE_RESPALDO = [
  { patron: /barrita/, categoria: CATEGORIA_BARRITAS },
  { patron: /harina|avena/, categoria: 'Harinas y Avena' },
  { patron: /pimienta|laurel|nuez moscada|condimento|oregano|pimenton|comino|curcuma|canela/, categoria: 'Especias' },
  { patron: /almendra|nuez|nueces|castana|avellana|pistacho|caju/, categoria: 'Frutos Secos' },
  { patron: /semilla|chia|quinoa|lino|girasol|zapallo|sesamo|amapola/, categoria: 'Semillas' },
  { patron: /lenteja|garbanzo|poroto|arveja|soja/, categoria: 'Legumbres' },
  { patron: /higo|anana|pasas|ciruela|damasco|arandano|datil|banana/, categoria: 'Frutas Desecadas' }
];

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
  const claveApi = clave(categoriaApi);
  const nombre = clave(p.nombre);

  if (claveApi === 'fuera de catalogo') return null;

  const buscar = (reglas, texto) =>
    reglas.find(({ patron }) => patron.test(texto))?.categoria;

  let principal =
    buscar(REGLAS_CATEGORIA_API, claveApi) ||
    buscar(REGLAS_NOMBRE_RESPALDO, nombre) ||
    categoriaApi;

  if (principal === CATEGORIA_BARRITAS && !/barrita/.test(nombre)) {
    principal = buscar(REGLAS_NOMBRE_RESPALDO, nombre) || 'Almacén Natural';
  }

  const lista = [principal];
  REGLAS_EXTRA_NOMBRE.forEach(({ patron, categoria }) => {
    if (patron.test(nombre)) lista.push(categoria);
  });

  return [...new Set(lista.filter(Boolean))];
};

// ---------- Productos ----------
const formatearPrecio = (numero) =>
  Number(numero).toLocaleString('es-AR', {
    style: 'currency', currency: 'ARS', maximumFractionDigits: 2
  });

const mapearProducto = (p) => {
  const categorias = calcularCategorias(p);
  if (!categorias) return null;               // "fuera de catálogo"

  const id = limpiarTexto(p.id);
  if (!id) return null;

  const precio = Number(p.precio) || 0;
  const disponible = p.stock !== false && precio > 0;
  const fraccion = Number(p.fraccion) || 0.5;
  const esPack = !p.porKg && categorias.includes(CATEGORIA_BARRITAS);

  const base = {
    id,
    nombre: limpiarTexto(p.nombre),
    categorias,
    imagen: p.imagen ? String(p.imagen) : null,
    disponible,
    sinStock: p.stock === false
  };

  if (p.porKg) {
    return {
      ...base,
      tipo: 'kilo',
      lineas: disponible
        ? [
            ['Medio kilo', formatearPrecio(Math.round(precio * fraccion * RECARGO_MEDIO_KILO))],
            ['Kilo', formatearPrecio(Math.round(precio * RECARGO_KILO_Y_UNIDAD))]
          ]
        : [],
      detalle: 'Venta por kilo y medio kilo',
      pedido: `${base.nombre} (por kilo)`
    };
  }

  return {
    ...base,
    tipo: esPack ? 'pack' : 'unidad',
    lineas: disponible
      ? [['Precio por unidad', formatearPrecio(Math.round(precio * RECARGO_KILO_Y_UNIDAD))]]
      : [],
    detalle: esPack ? `Se vende de a ${PACK_BARRITAS} unidades` : 'Venta por unidad',
    pedido: esPack ? `${base.nombre} (pack de ${PACK_BARRITAS} unidades)` : base.nombre
  };
};

// ---------- Fecha de actualización ----------
// dd/mm/yyyy hh:mm en hora de Argentina, sin importar la zona de la compu.
const formatearFechaHora = (fecha) => {
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(fecha);
  const parte = (tipo) => partes.find((p) => p.type === tipo)?.value;
  return `${parte('day')}/${parte('month')}/${parte('year')} ${parte('hour')}:${parte('minute')}`;
};

// Cuando se usa el archivo local, la fecha real es la de la última corrida de la Action.
const fechaDelArchivoLocal = async () => {
  try {
    const { actualizado } = JSON.parse(await readFile(JSON_META, 'utf8'));
    const fecha = new Date(actualizado);
    if (!Number.isNaN(fecha.getTime())) return fecha;
  } catch {
    // sin meta: se usa la fecha de modificación del archivo
  }
  return (await stat(JSON_LOCAL)).mtime;
};

// ---------- Carga del catálogo ----------
const cargarCatalogo = async () => {
  try {
    const respuesta = await fetch(API_URL, { signal: AbortSignal.timeout(15000) });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const data = await respuesta.json();
    if (!Array.isArray(data)) throw new Error('La API no devolvió una lista');
    console.log(`Catálogo descargado de la API (${data.length} productos).`);
    return { datos: data, fecha: new Date() };
  } catch (error) {
    console.warn(`No se pudo usar la API (${error.message}). Uso public/catalogo.json.`);
    return {
      datos: JSON.parse(await readFile(JSON_LOCAL, 'utf8')),
      fecha: await fechaDelArchivoLocal()
    };
  }
};

// ---------- Imágenes (descarga, achica y embebe) ----------
const existe = async (ruta) => access(ruta).then(() => true, () => false);

const imagenComoDataUri = async (rutaImagen) => {
  const archivo = path.join(CACHE, rutaImagen.replace(/[^\w.-]+/g, '_') + '.jpg');

  try {
    if (!(await existe(archivo))) {
      const url = rutaImagen.startsWith('http') ? rutaImagen : `${IMAGENES_BASE}${rutaImagen}`;
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

      const original = Buffer.from(await respuesta.arrayBuffer());
      const achicada = await sharp(original)
        .resize({ width: 420, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 72 })
        .toBuffer();

      await writeFile(archivo, achicada);
    }

    return `data:image/jpeg;base64,${(await readFile(archivo)).toString('base64')}`;
  } catch {
    return null;                               // sin foto: la tarjeta sigue funcionando
  }
};

const cargarImagenes = async (productos) => {
  await mkdir(CACHE, { recursive: true });

  const rutas = [...new Set(productos.map((p) => p.imagen).filter(Boolean))];
  const resultado = new Map();
  let hechas = 0;
  const cola = [...rutas];

  const trabajador = async () => {
    while (cola.length) {
      const ruta = cola.shift();
      resultado.set(ruta, await imagenComoDataUri(ruta));
      hechas += 1;
      if (hechas % 25 === 0 || hechas === rutas.length) {
        process.stdout.write(`\rImágenes: ${hechas}/${rutas.length}`);
      }
    }
  };

  await Promise.all(Array.from({ length: 8 }, trabajador));
  if (rutas.length) process.stdout.write('\n');

  const fallidas = [...resultado.values()].filter((v) => !v).length;
  if (fallidas) console.warn(`${fallidas} imágenes no se pudieron bajar; esas tarjetas van sin foto.`);

  return resultado;
};

// ---------- HTML ----------
const esc = (texto) =>
  String(texto)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const slug = (texto) => clave(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const enlaceWhatsapp = (mensaje) =>
  `https://wa.me/${TELEFONO}?text=${encodeURIComponent(mensaje)}`;

const tarjeta = (producto, imagenes) => {
  const foto = producto.imagen ? imagenes.get(producto.imagen) : null;

  const precios = producto.disponible
    ? producto.lineas
        .map(([etiqueta, valor]) => `<p class="precio"><span>${esc(etiqueta)}</span> <strong>${esc(valor)}</strong></p>`)
        .join('')
    : `<p class="sin-stock">${producto.sinStock ? 'Sin stock' : 'Consultar precio'}</p>`;

  const boton = producto.disponible
    ? `<a class="pedir" href="${esc(enlaceWhatsapp(`Hola! Quiero pedir: ${producto.pedido}`))}">Pedir por WhatsApp</a>`
    : `<a class="pedir pedir--consultar" href="${esc(enlaceWhatsapp(`Hola! Quiero consultar por: ${producto.pedido}`))}">Consultar por WhatsApp</a>`;

  return `
    <article class="tarjeta">
      ${foto ? `<img class="foto" src="${foto}" alt="">` : '<div class="foto foto--vacia"></div>'}
      <div class="cuerpo">
        <h3>${esc(producto.nombre)}</h3>
        <p class="detalle">${esc(producto.detalle)}</p>
        ${precios}
      </div>
      ${boton}
    </article>`;
};

const armarHtml = ({ secciones, imagenes, logoUri, fecha, total }) => {
  const indice = secciones
    .map(
      ({ nombre, productos }) =>
        `<a class="chip" href="#cat-${slug(nombre)}">${esc(nombre)} <small>${productos.length}</small></a>`
    )
    .join('');

  const cuerpo = secciones
    .map(
      ({ nombre, productos }) => `
    <section class="categoria" id="cat-${slug(nombre)}">
      <header class="categoria__cabecera">
        <h2>${esc(nombre)}</h2>
        <a class="volver" href="#indice">↑ Volver al índice</a>
      </header>
      <div class="grilla">
        ${productos.map((p) => tarjeta(p, imagenes)).join('')}
      </div>
    </section>`
    )
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Catálogo ${esc(NOMBRE_NEGOCIO)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;600;700&family=Six+Caps&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'League Spartan', 'Helvetica Neue', Arial, sans-serif; color: #2b2b1a; font-size: 10pt; }
  a { color: inherit; text-decoration: none; }

  /* Portada / índice */
  .portada { text-align: center; padding-top: 6mm; }
  .portada img { width: 60mm; height: auto; }
  .portada h1 { font-family: 'Six Caps', 'League Spartan', sans-serif; font-weight: 400; font-size: 46pt; letter-spacing: .05em; color: #3f5712; margin: 6mm 0 1mm; line-height: 1; }
  .portada .fecha { color: #6b7a45; margin: 0 0 8mm; }
  .portada .ayuda { max-width: 130mm; margin: 0 auto 8mm; line-height: 1.4; }
  .chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 3mm; margin-bottom: 10mm; }
  .chip { background: #434300; color: #fff; padding: 3mm 5mm; border-radius: 3mm; font-weight: 600; font-size: 11pt; }
  .chip small { opacity: .75; font-weight: 400; margin-left: 1mm; }
  .contacto-general { display: inline-block; background: #1a7f43; color: #fff; padding: 3.5mm 7mm; border-radius: 3mm; font-weight: 700; font-size: 12pt; }

  /* Categorías: cada una arranca en página nueva */
  .categoria { break-before: page; }
  .categoria__cabecera { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.2mm solid #faae51; margin-bottom: 5mm; padding-bottom: 2mm; break-after: avoid; }
  .categoria h2 { font-family: 'Six Caps', 'League Spartan', sans-serif; font-weight: 400; font-size: 30pt; letter-spacing: .05em; color: #3f5712; margin: 0; }
  .volver { color: #434300; font-weight: 600; font-size: 9.5pt; }

  .grilla { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
  .tarjeta { display: flex; flex-direction: column; border: .3mm solid #ddd; border-radius: 2.5mm; overflow: hidden; break-inside: avoid; background: #fff; }
  .foto { width: 100%; height: 32mm; object-fit: cover; display: block; background: #f3efe2; }
  .foto--vacia { background: #f3efe2; }
  .cuerpo { padding: 2.5mm 3mm; flex: 1; }
  .cuerpo h3 { font-size: 10.5pt; line-height: 1.15; margin: 0 0 1.2mm; color: #3f5712; }
  .detalle { margin: 0 0 1.5mm; font-size: 8pt; color: #6b7a45; }
  .precio { margin: 0; font-size: 9.5pt; display: flex; justify-content: space-between; gap: 2mm; }
  .precio strong { color: #434300; }
  .sin-stock { margin: 0; font-weight: 700; color: #a33; }
  .pedir { display: block; text-align: center; background: #1a7f43; color: #fff; font-weight: 600; font-size: 9pt; padding: 2.2mm 2mm; }
  .pedir--consultar { background: #6b7a45; }
  .leyenda { text-align: center; color: #6b7a45; font-size: 9pt; margin: 8mm 0 0; }
</style>
</head>
<body>
  <section class="portada" id="indice">
    ${logoUri ? `<img src="${logoUri}" alt="${esc(NOMBRE_NEGOCIO)}">` : ''}
    <h1>Catálogo ${esc(NOMBRE_NEGOCIO)}</h1>
    <p class="fecha">${esc(total)} productos · Precios actualizados al ${esc(fecha)}</p>
    <p class="ayuda">Tocá una categoría para ir directo a sus productos. En cada producto, el botón verde abre WhatsApp con el pedido ya escrito.</p>
    <nav class="chips">${indice}</nav>
    <a class="contacto-general" href="${esc(enlaceWhatsapp('Hola! Quisiera hacer una consulta.'))}">Escribinos por WhatsApp</a>
  </section>
  ${cuerpo}
  <p class="leyenda">Precios actualizados al ${esc(fecha)}</p>
</body>
</html>`;
};

// ---------- Programa principal ----------
const principal = async () => {
  const { datos, fecha: fechaActualizacion } = await cargarCatalogo();
  const productos = datos.map(mapearProducto).filter(Boolean);

  // Un producto aparece en cada categoría a la que pertenece (igual que los filtros del sitio).
  const porCategoria = new Map();
  productos.forEach((producto) =>
    producto.categorias.forEach((categoria) => {
      const k = clave(categoria);
      if (!porCategoria.has(k)) porCategoria.set(k, { nombre: categoria, productos: [] });
      porCategoria.get(k).productos.push(producto);
    })
  );

  const posicion = (nombre) => {
    const i = ORDEN_CATEGORIAS.findIndex((orden) => clave(orden) === clave(nombre));
    return i === -1 ? ORDEN_CATEGORIAS.length : i;
  };

  const secciones = [...porCategoria.values()]
    .sort((a, b) => posicion(a.nombre) - posicion(b.nombre))
    .map((seccion) => ({
      ...seccion,
      productos: seccion.productos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    }));

  console.log(`${productos.length} productos en ${secciones.length} categorías.`);

  const imagenes = SIN_IMAGENES ? new Map() : await cargarImagenes(productos);

  const logoUri = (await existe(LOGO))
    ? `data:image/png;base64,${(await readFile(LOGO)).toString('base64')}`
    : null;

  const fecha = formatearFechaHora(fechaActualizacion);
  const html = armarHtml({ secciones, imagenes, logoUri, fecha, total: productos.length });

  const navegador = await puppeteer.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || undefined,
    args: process.getuid?.() === 0 ? ['--no-sandbox'] : []
  });

  try {
    const pagina = await navegador.newPage();
    await pagina.setContent(html, { waitUntil: 'load', timeout: 60000 });
    await pagina.evaluate(() => document.fonts.ready);

    await pagina.pdf({
      path: SALIDA,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      outline: true,      // marcadores laterales (categorías y productos)
      tagged: true        // PDF accesible
    });
  } finally {
    await navegador.close();
  }

  console.log(`Listo: ${SALIDA}`);
};

principal().catch((error) => {
  console.error('Error al generar el PDF:', error);
  process.exit(1);
});
