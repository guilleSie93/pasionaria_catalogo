// Suma de productos y mensaje para el proveedor (lo usan la pantalla y el servidor).
export const WHATSAPP_PROVEEDOR = '5493416516923';

const unidadDe = (presentacion) =>
  String(presentacion || '').toLowerCase().startsWith('kg') ? 'kg' : 'u.';

export function resumirProductos(pedidos) {
  const suma = new Map();

  for (const pedido of pedidos) {
    for (const item of pedido.items) {
      const unidad = unidadDe(item.presentacion);
      const clave = `${item.nombre.trim().toLowerCase()}|${unidad}`;
      const fila = suma.get(clave) ?? { productoId: item.productoId, nombre: item.nombre, unidad, cantidad: 0 };

      fila.cantidad = Math.round((fila.cantidad + item.cantidad) * 100) / 100;
      suma.set(clave, fila);
    }
  }

  return [...suma.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export const cantidadResumen = (fila) =>
  `${fila.cantidad.toLocaleString('es-AR', { maximumFractionDigits: 2 })} ${fila.unidad}`;

// El mensaje lleva solo los productos y sus cantidades.
export function enlaceProveedor(_codigo, resumen) {
  const mensaje = resumen
    .map((fila) => `• ${fila.nombre}: ${cantidadResumen(fila)}`)
    .join('\n');

  return `https://wa.me/${WHATSAPP_PROVEEDOR}?text=${encodeURIComponent(mensaje)}`;
}
