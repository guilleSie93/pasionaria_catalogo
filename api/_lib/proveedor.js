import { consultar } from './db.js';
import { mapearPedido, mapearItem } from './pedidos.js';

// Pedidos de clientes con sus productos. "donde" es siempre SQL fijo; los datos van en params.
export async function pedidosConItems(donde, params = []) {
  const pedidos = await consultar(
    `select p.* from pedidos p where ${donde} order by p.id`,
    params
  );

  if (!pedidos.length) return [];

  const items = await consultar(
    `select i.* from pedido_items i join pedidos p on p.id = i.pedido_id
     where ${donde} order by i.id`,
    params
  );

  return pedidos.map((pedido) => ({
    ...mapearPedido(pedido),
    items: items.filter((i) => i.pedido_id === pedido.id).map(mapearItem)
  }));
}

export const mapearCostos = (fila) => {
  const num = (v) => (v === null || v === undefined ? null : Number(v));

  return {
    total: num(fila.total),
    totalEfectivo: num(fila.total_efectivo),
    ajustePct: num(fila.ajuste_pct),
    totalCompleto: fila.total_completo
  };
};
