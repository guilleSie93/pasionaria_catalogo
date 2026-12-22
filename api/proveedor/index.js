import { consultar } from '../_lib/db.js';
import { exigirAdmin } from '../_lib/auth.js';
import {
  envolver, responder, metodoNoPermitido, validarEscritura, leerCuerpo, ErrorHttp
} from '../_lib/http.js';
import { pedidosConItems, mapearCostos } from '../_lib/proveedor.js';
import { resumirProductos } from '../../src/composables/proveedor.js';
import { totalizar } from '../../src/composables/costos.js';

// Abierto = todavía no se pidió al proveedor y no está cancelado.
const ABIERTO = "p.pedido_proveedor_id is null and p.estado <> 'cancelado'";

export default envolver(async (req, res) => {
  if (!['GET', 'POST'].includes(req.method)) {
    return metodoNoPermitido(res, ['GET', 'POST']);
  }

  const admin = await exigirAdmin(req);

  if (req.method === 'GET') {
    const historial = await consultar(
      `select pp.id, pp.codigo, pp.creado_en, a.usuario,
              pp.total, pp.total_efectivo, pp.ajuste_pct, pp.total_completo,
              (select count(*)::int from pedidos p where p.pedido_proveedor_id = pp.id) as pedidos
       from pedidos_proveedor pp left join admins a on a.id = pp.creado_por
       order by pp.id desc`
    );

    return responder(res, 200, {
      abiertos: await pedidosConItems(ABIERTO),
      historial: historial.map((f) => ({
        id: f.id,
        codigo: f.codigo,
        creadoEn: f.creado_en,
        creadoPor: f.usuario,
        cantidadPedidos: f.pedidos,
        ...mapearCostos(f)
      }))
    });
  }

  validarEscritura(req);

  const { pedidoIds, precios = [], ajustePct = 0 } = leerCuerpo(req);

  if (
    !Array.isArray(pedidoIds) || !pedidoIds.length || pedidoIds.length > 1000 ||
    !pedidoIds.every((id) => Number.isInteger(id) && id > 0)
  ) {
    throw new ErrorHttp(400, 'Elegí al menos un pedido');
  }

  const ajuste = Number(ajustePct);

  if (!Number.isFinite(ajuste) || ajuste < -100 || ajuste > 500) {
    throw new ErrorHttp(400, 'El porcentaje no es válido');
  }

  if (!Array.isArray(precios) || precios.length > 1000) {
    throw new ErrorHttp(400, 'Precios inválidos');
  }

  const ids = [...new Set(pedidoIds)];
  const yaCerrado = 'Alguno de los pedidos ya se cerró o se canceló. Actualizá la página.';

  // Las cantidades salen de la base; del navegador solo llega el precio de cada producto.
  const elegidos = await pedidosConItems(
    `p.id in (select value::int from jsonb_array_elements_text($1::jsonb)) and ${ABIERTO}`,
    [JSON.stringify(ids)]
  );

  if (elegidos.length !== ids.length) throw new ErrorHttp(409, yaCerrado);

  const precioDe = new Map(precios.map((p) => [`${p?.nombre}|${p?.unidad}`, Number(p?.precioUnitario)]));
  const costos = totalizar(
    resumirProductos(elegidos).map((fila) => {
      const precio = precioDe.get(`${fila.nombre}|${fila.unidad}`);

      return { ...fila, precioUnitario: precio > 0 && precio < 1e9 ? precio : null };
    }),
    ajuste
  );

  // Una sola sentencia: o se cierran todos los elegidos o ninguno (evita pedir dos veces).
  const [creado] = await consultar(
    `with libres as (
       select p.id from pedidos p
       where p.id in (select value::int from jsonb_array_elements_text($1::jsonb)) and ${ABIERTO}
       for update
     ), nuevo as (
       insert into pedidos_proveedor
         (creado_por, total, total_efectivo, ajuste_pct, total_completo, detalle)
       select $2::int, $4::numeric, $5::numeric, $6::numeric, $7::boolean, $8::jsonb where (select count(*) from libres) = $3::int
       returning id, codigo
     ), marcados as (
       update pedidos set pedido_proveedor_id = nuevo.id, actualizado_en = now()
       from nuevo where pedidos.id in (select id from libres)
       returning 1
     )
     select id, codigo from nuevo`,
    [
      JSON.stringify(ids), admin.id, ids.length,
      costos.total, costos.totalEfectivo, ajuste, costos.completo, JSON.stringify(costos.lineas)
    ]
  );

  if (!creado) {
    throw new ErrorHttp(409, yaCerrado);
  }

  responder(res, 201, { id: creado.id, codigo: creado.codigo });
});
