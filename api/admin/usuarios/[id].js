import { consultar } from '../../_lib/db.js';
import { exigirAdmin, hashPassword, validarPassword } from '../../_lib/auth.js';
import {
  envolver, responder, metodoNoPermitido, validarEscritura, leerCuerpo, ErrorHttp
} from '../../_lib/http.js';

export default envolver(async (req, res) => {
  if (!['PATCH', 'DELETE'].includes(req.method)) {
    return metodoNoPermitido(res, ['PATCH', 'DELETE']);
  }

  const actual = await exigirAdmin(req);
  const id = Number(req.query.id);

  if (!Number.isInteger(id)) throw new ErrorHttp(400, 'Id inválido');

  const [objetivo] = await consultar('select id from admins where id = $1', [id]);

  if (!objetivo) throw new ErrorHttp(404, 'Usuario no encontrado');

  if (req.method === 'PATCH') {
    validarEscritura(req);

    const { password } = leerCuerpo(req);

    validarPassword(password);

    await consultar('update admins set password_hash = $1 where id = $2', [
      await hashPassword(password),
      id
    ]);

    return responder(res, 200, { ok: true });
  }

  validarEscritura(req, { conCuerpo: false });

  if (id === actual.id) {
    throw new ErrorHttp(400, 'No podés eliminar tu propio usuario');
  }

  await consultar('delete from admins where id = $1', [id]);
  responder(res, 200, { ok: true });
});
