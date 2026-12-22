import { exigirAdmin } from '../_lib/auth.js';
import { envolver, responder, metodoNoPermitido } from '../_lib/http.js';

export default envolver(async (req, res) => {
  if (req.method !== 'GET') return metodoNoPermitido(res, ['GET']);

  const admin = await exigirAdmin(req);

  responder(res, 200, { id: admin.id, usuario: admin.usuario, nombre: admin.nombre });
});
