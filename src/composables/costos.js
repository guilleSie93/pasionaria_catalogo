// Cuánto cuesta el pedido al proveedor, con los precios de la API (sin recargos).
import { sinTildes } from './formato.js';

// La misma fuente que usa el porfolio.
const API_CATALOGO =
  import.meta.env?.VITE_CATALOGO_URL ||
  (import.meta.env?.DEV ? '/fcnuts/api/catalogo' : '/catalogo.json');

const redondear = (n) => Math.round(n * 100) / 100;

export async function cargarCatalogo() {
  const respuesta = await fetch(API_CATALOGO);

  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);

  return respuesta.json();
}

// Agrega a cada fila del resumen su precio por kilo o unidad.
export function ponerPrecios(resumen, catalogo) {
  const porId = new Map(catalogo.map((p) => [String(p.id).trim(), p]));
  const porNombre = new Map(catalogo.map((p) => [sinTildes(p.nombre).trim(), p]));

  return resumen.map((fila) => {
    const producto = porId.get(String(fila.productoId)) ?? porNombre.get(sinTildes(fila.nombre).trim());
    const precio = Number(producto?.precio);
    // Si la API lo vende distinto (kilo contra unidad), el precio no sirve.
    const sirve = precio > 0 && Boolean(producto.porKg) === (fila.unidad === 'kg');

    return { ...fila, precioUnitario: sirve ? precio : null };
  });
}

// ajustePct negativo = descuento, positivo = recargo.
export function totalizar(filas, ajustePct) {
  const lineas = filas.map((fila) => ({
    ...fila,
    subtotal: fila.precioUnitario === null ? null : redondear(fila.precioUnitario * fila.cantidad)
  }));
  const total = redondear(lineas.reduce((suma, l) => suma + (l.subtotal ?? 0), 0));

  return {
    lineas,
    total,
    totalEfectivo: Math.round(total * (1 + ajustePct / 100)),
    completo: lineas.every((l) => l.subtotal !== null)
  };
}

export const textoAjuste = (pct) =>
  !pct ? 'sin ajuste' : `${Math.abs(pct).toLocaleString('es-AR')}% de ${pct < 0 ? 'descuento' : 'recargo'}`;
