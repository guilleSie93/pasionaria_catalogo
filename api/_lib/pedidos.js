import { consultar } from './db.js';
import { ErrorHttp } from './http.js';
import { precioDeLista, subtotalDeLista } from '../../src/composables/precios.js';

export const ESTADOS = ['nuevo', 'confirmado', 'entregado', 'cancelado'];
export const CANALES = ['minorista', 'mayorista'];

const MAX_ITEMS = 150;
const redondear = (n) => Math.round(n * 100) / 100;
const num = (v) => (v === null || v === undefined ? null : Number(v));

function texto(valor, campo, { max = 200, requerido = false } = {}) {
  const limpio = typeof valor === 'string' ? valor.trim() : '';

  if (!limpio) {
    if (requerido) throw new ErrorHttp(400, `Falta ${campo}`);
    return null;
  }

  if (limpio.length > max) {
    throw new ErrorHttp(400, `${campo} es demasiado largo`);
  }

  return limpio;
}

// Número >= 0, o null si viene vacío. Cualquier otra cosa es un error.
function numeroOpcional(valor, campo) {
  if (valor === null || valor === undefined || valor === '') return null;

  const n = Number(valor);

  if (!Number.isFinite(n) || n < 0) {
    throw new ErrorHttp(400, `${campo} inválido`);
  }

  return n;
}

export function validarCliente(cliente = {}) {
  const nombre = texto(cliente.nombre, 'el nombre', { max: 120, requerido: true });
  const telefono = texto(cliente.telefono, 'el teléfono', { max: 40, requerido: true });

  if (telefono.replace(/\D/g, '').length < 6) {
    throw new ErrorHttp(400, 'El teléfono no es válido');
  }

  return {
    nombre,
    telefono,
    formaPago: texto(cliente.formaPago, 'la forma de pago', { max: 40 })
  };
}

// Normaliza los ítems. En mayorista el servidor calcula los mismos precios que el porfolio.
export function validarItems(items, canal) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ErrorHttp(400, 'El pedido no tiene productos');
  }

  if (items.length > MAX_ITEMS) {
    throw new ErrorHttp(400, `El pedido supera los ${MAX_ITEMS} productos`);
  }

  return items.map((item) => {
    const cantidad = Number(item?.cantidad);

    if (!Number.isFinite(cantidad) || cantidad <= 0 || cantidad > 10000) {
      throw new ErrorHttp(400, 'Hay una cantidad inválida en el pedido');
    }

    const base = {
      producto_id: texto(String(item.id ?? ''), 'el id del producto', { max: 120 }),
      nombre: texto(item.nombre, 'el nombre del producto', { requerido: true }),
      categoria: texto(item.categoria, 'la categoría', { max: 120 }),
      presentacion: texto(item.presentacion, 'la presentación', { max: 60 }),
      cantidad: redondear(cantidad)
    };

    if (canal === 'mayorista') {
      const precioBase = Number(item.precioBase);

      if (!Number.isFinite(precioBase) || precioBase <= 0) {
        throw new ErrorHttp(400, `"${base.nombre}" no tiene precio base`);
      }

      const porKg = String(base.presentacion || '').startsWith('kg');
      const paso = porKg ? 0.5 : 1;

      if (!Number.isInteger(base.cantidad / paso)) {
        throw new ErrorHttp(400, `"${base.nombre}" se vende de a ${porKg ? 'medio kilo' : 'unidades enteras'}`);
      }

      return {
        ...base,
        precio_base: precioBase,
        precio_unitario: precioDeLista(precioBase),
        subtotal: subtotalDeLista(precioBase, base.cantidad, porKg)
      };
    }

    return {
      ...base,
      precio_base: null,
      precio_unitario: numeroOpcional(item.precioUnitario, 'El precio unitario'),
      subtotal: numeroOpcional(item.subtotal, 'El subtotal')
    };
  });
}

export function totalesDe(items) {
  return {
    total: redondear(items.reduce((suma, item) => suma + (item.subtotal ?? 0), 0)),
    completo: items.every((item) => item.subtotal !== null)
  };
}

// Inserta pedido e ítems en una sola sentencia (atómica).
export async function guardarPedido({
  canal, cliente, notas, items, total, completo, creadoPor
}) {
  const filas = await consultar(
    `with nuevo as (
       insert into pedidos
         (canal, cliente_nombre, cliente_telefono, forma_pago, notas,
          total, total_completo, recargo_pct, creado_por)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       returning id, codigo, creado_en
     ), insertados as (
       insert into pedido_items
         (pedido_id, producto_id, nombre, categoria, presentacion,
          cantidad, precio_base, precio_unitario, subtotal)
       select nuevo.id, i.producto_id, i.nombre, i.categoria, i.presentacion,
              i.cantidad, i.precio_base, i.precio_unitario, i.subtotal
       from nuevo,
            jsonb_to_recordset($10::jsonb) as i(
              producto_id text, nombre text, categoria text, presentacion text,
              cantidad numeric, precio_base numeric, precio_unitario numeric, subtotal numeric)
       returning 1
     )
     select id, codigo, creado_en from nuevo`,
    [
      canal,
      cliente.nombre,
      cliente.telefono,
      cliente.formaPago,
      notas,
      total,
      completo,
      null,
      creadoPor,
      JSON.stringify(items)
    ]
  );

  return filas[0];
}

export const mapearPedido = (fila) => ({
  id: fila.id,
  codigo: fila.codigo,
  canal: fila.canal,
  estado: fila.estado,
  cliente: { nombre: fila.cliente_nombre, telefono: fila.cliente_telefono },
  formaPago: fila.forma_pago,
  notas: fila.notas,
  total: num(fila.total),
  totalCompleto: fila.total_completo,
  recargoPct: num(fila.recargo_pct),
  creadoEn: fila.creado_en,
  actualizadoEn: fila.actualizado_en,
  cantidadItems: fila.cantidad_items,
  proveedorCodigo: fila.proveedor_codigo ?? null
});

export const mapearItem = (fila) => ({
  id: fila.id,
  productoId: fila.producto_id,
  nombre: fila.nombre,
  categoria: fila.categoria,
  presentacion: fila.presentacion,
  cantidad: num(fila.cantidad),
  precioBase: num(fila.precio_base),
  precioUnitario: num(fila.precio_unitario),
  subtotal: num(fila.subtotal)
});

export const escaparLike = (valor) => valor.replace(/[\\%_]/g, '\\$&');
