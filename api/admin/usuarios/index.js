import { consultar } from '../../_lib/db.js';
import {
  exigirAdmin, hashPassword, normalizarUsuario, usuarioValido, validarPassword
} from '../../_lib/auth.js';
import {
  envolver, responder, metodoNoPermitido, validarEscritura, leerCuerpo, ErrorHttp
} from '../../_lib/http.js';

export default envolver(async (req, res) => {
  if (!['GET', 'POST'].includes(req.method)) {
    return metodoNoPermitido(res, ['GET', 'POST']);
  }

  const actual = await exigirAdmin(req);

  if (req.method === 'GET') {
    const filas = await consultar(
      'select id, usuario, nombre, creado_en from admins order by id'
    );

    return responder(res, 200, {
      usuarios: filas.map((f) => ({
        id: f.id,
        usuario: f.usuario,
        nombre: f.nombre,
        creadoEn: f.creado_en,
        esActual: f.id === actual.id
      }))
    });
  }

  validarEscritura(req);

  const { usuario, nombre, password } = leerCuerpo(req);
  const clave = normalizarUsuario(usuario);

  if (!usuarioValido(clave)) {
    throw new ErrorHttp(400, 'El usuario debe tener entre 3 y 32 letras, números, punto, guion o guion bajo');
  }

  validarPassword(password);

  const existente = await consultar('select 1 from admins where usuario = $1', [clave]);

  if (existente.length) throw new ErrorHttp(409, 'Ese usuario ya existe');

  const [creado] = await consultar(
    `insert into admins (usuario, nombre, password_hash) values ($1, $2, $3)
     returning id, usuario, nombre`,
    [clave, typeof nombre === 'string' ? nombre.trim().slice(0, 120) || null : null, await hashPassword(password)]
  );

  responder(res, 201, creado);
});
