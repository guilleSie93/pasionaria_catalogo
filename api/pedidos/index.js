import { consultar } from '../_lib/db.js';
import { adminActual, exigirAdmin } from '../_lib/auth.js';
import {
  envolver, responder, metodoNoPermitido, validarEscritura, leerCuerpo, ErrorHttp
} from '../_lib/http.js';
import {
  ESTADOS, CANALES, validarCliente, validarItems, totalesDe, guardarPedido, mapearPedido, escaparLike
} from '../_lib/pedidos.js';

const ZONA = 'America/Argentina/Buenos_Aires';
const LIMITE_POR_TELEFONO = 5; // pedidos públicos por teléfono cada 10 minutos

// GET: listado (solo admin)
async function listar(req, res) {
  await exigirAdmin(req);

  const { estado, canal, cierre, q, desde, hasta } = req.query;
  const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 25, 1), 100);
  const desplazamiento = Math.max(parseInt(req.query.desplazamiento, 10) || 0, 0);

  const params = [];
  const filtros = [];
  const agregar = (valor) => {
    params.push(valor);
    return `$${params.length}`;
  };

  if (ESTADOS.includes(estado)) filtros.push(`p.estado = ${agregar(estado)}`);
  if (CANALES.includes(canal)) filtros.push(`p.canal = ${agregar(canal)}`);
  if (cierre === 'abierto') filtros.push("p.pedido_proveedor_id is null and p.estado <> 'cancelado'");
  if (cierre === 'cerrado') filtros.push('p.pedido_proveedor_id is not null');

  if (typeof q === 'string' && q.trim()) {
    const n = agregar(`%${escaparLike(q.trim())}%`);
    filtros.push(
      `(p.codigo ilike ${n} or p.cliente_nombre ilike ${n} or p.cliente_telefono ilike ${n})`
    );
  }

  const fecha = /^\d{4}-\d{2}-\d{2}$/;

  if (fecha.test(desde || '')) {
    filtros.push(`p.creado_en >= (${agregar(desde)}::date)::timestamp at time zone '${ZONA}'`);
  }

  if (fecha.test(hasta || '')) {
    filtros.push(`p.creado_en < ((${agregar(hasta)}::date + 1)::timestamp at time zone '${ZONA}')`);
  }

  const donde = filtros.length ? `where ${filtros.join(' and ')}` : '';
  const pLimite = agregar(limite);
  const pDesplazamiento = agregar(desplazamiento);

  const filas = await consultar(
    `select p.*,
            (select count(*)::int from pedido_items i where i.pedido_id = p.id) as cantidad_items,
            (select pp.codigo from pedidos_proveedor pp where pp.id = p.pedido_proveedor_id) as proveedor_codigo,
            count(*) over()::int as total_filas
     from pedidos p
     ${donde}
     order by p.creado_en desc, p.id desc
     limit ${pLimite} offset ${pDesplazamiento}`,
    params
  );

  responder(res, 200, {
    pedidos: filas.map(mapearPedido),
    total: filas[0]?.total_filas ?? 0
  });
}

// POST: crear pedido. Minorista = público (lo envía el carrito). Mayorista = solo admin.
async function crear(req, res) {
  validarEscritura(req);

  const cuerpo = leerCuerpo(req);
  const canal = cuerpo.canal === 'mayorista' ? 'mayorista' : 'minorista';

  let admin = null;

  if (canal === 'mayorista') {
    admin = await exigirAdmin(req);
  } else {
    admin = await adminActual(req);
  }

  const cliente = validarCliente(cuerpo.cliente);
  const items = validarItems(cuerpo.items, canal);
  const { total, completo } = totalesDe(items);

  if (canal === 'minorista') {
    const digitos = cliente.telefono.replace(/\D/g, '');
    const [{ cantidad }] = await consultar(
      `select count(*)::int as cantidad from pedidos
       where canal = 'minorista'
         and regexp_replace(cliente_telefono, '\\D', '', 'g') = $1
         and creado_en > now() - interval '10 minutes'`,
      [digitos]
    );

    if (cantidad >= LIMITE_POR_TELEFONO) {
      throw new ErrorHttp(429, 'Enviaste muchos pedidos seguidos. Probá en unos minutos.');
    }
  }

  const notas = typeof cuerpo.notas === 'string' ? cuerpo.notas.trim().slice(0, 1000) || null : null;

  const pedido = await guardarPedido({
    canal,
    cliente,
    notas,
    items,
    total,
    completo,
    creadoPor: canal === 'mayorista' ? admin.id : null
  });

  responder(res, 201, { id: pedido.id, codigo: pedido.codigo, total, totalCompleto: completo });
}

export default envolver(async (req, res) => {
  if (req.method === 'GET') return listar(req, res);
  if (req.method === 'POST') return crear(req, res);

  metodoNoPermitido(res, ['GET', 'POST']);
});
