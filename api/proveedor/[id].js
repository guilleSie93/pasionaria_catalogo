import { consultar } from '../_lib/db.js';
import { exigirAdmin } from '../_lib/auth.js';
import { envolver, responder, metodoNoPermitido, ErrorHttp } from '../_lib/http.js';
import { pedidosConItems, mapearCostos } from '../_lib/proveedor.js';
import { resumirProductos } from '../../src/composables/proveedor.js';

export default envolver(async (req, res) => {
  if (req.method !== 'GET') return metodoNoPermitido(res, ['GET']);

  await exigirAdmin(req);

  const [cabecera] = await consultar(
    `select pp.id, pp.codigo, pp.creado_en, a.usuario,
            pp.total, pp.total_efectivo, pp.ajuste_pct, pp.total_completo, pp.detalle
     from pedidos_proveedor pp left join admins a on a.id = pp.creado_por
     where pp.codigo = $1`,
    [String(req.query.id || '').toUpperCase()]
  );

  if (!cabecera) throw new ErrorHttp(404, 'Pedido a proveedor no encontrado');

  const pedidos = await pedidosConItems('p.pedido_proveedor_id = $1', [cabecera.id]);

  responder(res, 200, {
    id: cabecera.id,
    codigo: cabecera.codigo,
    creadoEn: cabecera.creado_en,
    creadoPor: cabecera.usuario,
    pedidos,
    // El detalle guardado conserva los precios del día en que se cerró.
    resumen: cabecera.detalle ?? resumirProductos(pedidos),
    ...mapearCostos(cabecera)
  });
});
