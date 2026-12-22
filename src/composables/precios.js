// Precios del porfolio: la usan el pedido mayorista (pantalla y servidor).
// Si cambiás los recargos en Porfolio.vue, cambialos también acá.
export const RECARGO_KILO_Y_UNIDAD = 1.4; // +40% (kilo y unidad)
export const RECARGO_MEDIO_KILO = 1.5;    // +50% (medio kilo)

export const precioDeLista = (precioBase) =>
  Math.round(Number(precioBase) * RECARGO_KILO_Y_UNIDAD);

export const precioMedioKilo = (precioBase) =>
  Math.round(Number(precioBase) * 0.5 * RECARGO_MEDIO_KILO);

// Igual que el carrito: kilos enteros a precio de kilo y el medio kilo suelto a su precio.
export function subtotalDeLista(precioBase, cantidad, porKg) {
  if (!porKg) return precioDeLista(precioBase) * cantidad;

  const medios = Math.round(cantidad * 2);

  return (
    Math.floor(medios / 2) * precioDeLista(precioBase) +
    (medios % 2) * precioMedioKilo(precioBase)
  );
}
