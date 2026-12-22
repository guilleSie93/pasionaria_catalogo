import { consultar } from '../_lib/db.js';
import { exigirAdmin } from '../_lib/auth.js';
import { envolver, responder, metodoNoPermitido } from '../_lib/http.js';
import { ESTADOS, CANALES } from '../_lib/pedidos.js';

const ZONA = 'America/Argentina/Buenos_Aires';

// Solo estas expresiones se usan en SQL (lista cerrada, sin datos del usuario).
const DESDE = {
  hoy: `date_trunc('day', now() at time zone '${ZONA}') at time zone '${ZONA}'`,
  '7d': "now() - interval '7 days'",
  '30d': "now() - interval '30 days'",
  mes: `date_trunc('month', now() at time zone '${ZONA}') at time zone '${ZONA}'`,
  todo: "'-infinity'::timestamptz"
};

export default envolver(async (req, res) => {
  if (req.method !== 'GET') return metodoNoPermitido(res, ['GET']);

  await exigirAdmin(req);

  const periodo = Object.hasOwn(DESDE, req.query.periodo) ? req.query.periodo : '7d';
  const desde = DESDE[periodo];

  const [totales, porEstado, porCanal, top] = await Promise.all([
    consultar(
      `select count(*)::int as pedidos,
              coalesce(sum(total), 0)::float8 as monto
       from pedidos
       where creado_en >= ${desde} and estado <> 'cancelado'`
    ),
    consultar(
      `select estado, count(*)::int as cantidad, coalesce(sum(total), 0)::float8 as monto
       from pedidos where creado_en >= ${desde} group by estado`
    ),
    consultar(
      `select canal, count(*)::int as pedidos, coalesce(sum(total), 0)::float8 as monto
       from pedidos where creado_en >= ${desde} and estado <> 'cancelado' group by canal`
    ),
    consultar(
      `select i.nombre,
              case when i.presentacion ilike 'kg%' then 'kg' else 'u.' end as unidad,
              count(distinct i.pedido_id)::int as pedidos,
              sum(i.cantidad)::float8 as cantidad
       from pedido_items i join pedidos p on p.id = i.pedido_id
       where p.creado_en >= ${desde} and p.estado <> 'cancelado'
       group by 1, 2
       order by pedidos desc, cantidad desc
       limit 10`
    )
  ]);

  const { pedidos, monto } = totales[0];

  responder(res, 200, {
    periodo,
    totales: {
      pedidos,
      monto,
      ticketPromedio: pedidos ? Math.round(monto / pedidos) : 0
    },
    porEstado: ESTADOS.map((estado) => ({
      estado,
      cantidad: porEstado.find((f) => f.estado === estado)?.cantidad ?? 0,
      monto: porEstado.find((f) => f.estado === estado)?.monto ?? 0
    })),
    porCanal: CANALES.map((canal) => ({
      canal,
      pedidos: porCanal.find((f) => f.canal === canal)?.pedidos ?? 0,
      monto: porCanal.find((f) => f.canal === canal)?.monto ?? 0
    })),
    topProductos: top
  });
});
