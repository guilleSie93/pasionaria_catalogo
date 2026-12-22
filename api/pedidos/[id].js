import { consultar } from '../_lib/db.js';
import { exigirAdmin } from '../_lib/auth.js';
import {
  envolver, responder, metodoNoPermitido, validarEscritura, leerCuerpo, ErrorHttp
} from '../_lib/http.js';
import { ESTADOS, mapearPedido, mapearItem } from '../_lib/pedidos.js';

// Acepta el id numérico (42) o el código visible (PAS-00042).
function condicion(identificador) {
  const valor = String(identificador || '').trim();

  if (/^\d+$/.test(valor)) return { sql: 'p.id = $1', param: Number(valor) };

  return { sql: 'p.codigo = $1', param: valor.toUpperCase() };
}

async function buscar(identificador) {
  const { sql, param } = condicion(identificador);

  const filas = await consultar(
    `select p.*, (select count(*)::int from pedido_items i where i.pedido_id = p.id) as cantidad_items,
            a.usuario as creado_por_usuario,
            (select pp.codigo from pedidos_proveedor pp where pp.id = p.pedido_proveedor_id) as proveedor_codigo
     from pedidos p left join admins a on a.id = p.creado_por
     where ${sql}`,
    [param]
  );

  if (!filas[0]) throw new ErrorHttp(404, 'Pedido no encontrado');

  const items = await consultar(
    'select * from pedido_items where pedido_id = $1 order by id',
    [filas[0].id]
  );

  return {
    ...mapearPedido(filas[0]),
    creadoPor: filas[0].creado_por_usuario,
    items: items.map(mapearItem)
  };
}

export default envolver(async (req, res) => {
  if (!['GET', 'PATCH'].includes(req.method)) {
    return metodoNoPermitido(res, ['GET', 'PATCH']);
  }

  await exigirAdmin(req);

  if (req.method === 'GET') {
    return responder(res, 200, await buscar(req.query.id));
  }

  validarEscritura(req);

  const { estado, notas } = leerCuerpo(req);
  const cambios = [];
  const params = [];

  if (estado !== undefined) {
    if (!ESTADOS.includes(estado)) throw new ErrorHttp(400, 'Estado inválido');

    params.push(estado);
    cambios.push(`estado = $${params.length}`);
  }

  if (notas !== undefined) {
    params.push(typeof notas === 'string' ? notas.trim().slice(0, 1000) || null : null);
    cambios.push(`notas = $${params.length}`);
  }

  if (cambios.length === 0) throw new ErrorHttp(400, 'No hay cambios para guardar');

  const pedido = await buscar(req.query.id);

  params.push(pedido.id);
  await consultar(
    `update pedidos set ${cambios.join(', ')}, actualizado_en = now() where id = $${params.length}`,
    params
  );

  responder(res, 200, await buscar(pedido.id));
});
