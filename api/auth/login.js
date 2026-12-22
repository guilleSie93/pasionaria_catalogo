import { consultar } from '../_lib/db.js';
import {
  verificarPassword, crearToken, cookieSesion, normalizarUsuario
} from '../_lib/auth.js';
import {
  envolver, responder, metodoNoPermitido, validarEscritura, leerCuerpo, ErrorHttp
} from '../_lib/http.js';

const MAX_INTENTOS = 5; // por usuario, cada 15 minutos

export default envolver(async (req, res) => {
  if (req.method !== 'POST') return metodoNoPermitido(res, ['POST']);

  validarEscritura(req);

  const { usuario, password } = leerCuerpo(req);
  const nombre = normalizarUsuario(usuario);

  if (!nombre || typeof password !== 'string' || !password || password.length > 200) {
    throw new ErrorHttp(400, 'Ingresá usuario y contraseña');
  }

  const [{ intentos }] = await consultar(
    `select count(*)::int as intentos from login_fallidos
     where usuario = $1 and creado_en > now() - interval '15 minutes'`,
    [nombre]
  );

  if (intentos >= MAX_INTENTOS) {
    throw new ErrorHttp(429, 'Demasiados intentos. Probá de nuevo en 15 minutos.');
  }

  const [admin] = await consultar(
    'select id, usuario, nombre, password_hash from admins where usuario = $1',
    [nombre]
  );

  const correcta = await verificarPassword(password, admin?.password_hash);

  if (!admin || !correcta) {
    await consultar('insert into login_fallidos (usuario) values ($1)', [nombre]);
    await consultar("delete from login_fallidos where creado_en < now() - interval '1 day'");

    throw new ErrorHttp(401, 'Usuario o contraseña incorrectos');
  }

  await consultar('delete from login_fallidos where usuario = $1', [nombre]);

  res.setHeader('Set-Cookie', cookieSesion(crearToken(admin)));
  responder(res, 200, { usuario: admin.usuario, nombre: admin.nombre });
});
