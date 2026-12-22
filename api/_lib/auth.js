import { scrypt, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { consultar } from './db.js';
import { ErrorHttp } from './http.js';

const scryptAsync = promisify(scrypt);

const N = 16384;
const R = 8;
const P = 1;
const LARGO = 64;

export const NOMBRE_COOKIE = 'sesion';
const DURACION_SEGUNDOS = 7 * 24 * 60 * 60;

// ---------- Contraseñas ----------
export async function hashPassword(password) {
  const sal = randomBytes(16);
  const hash = await scryptAsync(password, sal, LARGO, { N, r: R, p: P });

  return `scrypt$${N}$${R}$${P}$${sal.toString('base64')}$${hash.toString('base64')}`;
}

let hashFalso = null;

// Si el hash guardado no existe (usuario inexistente) se compara contra uno falso,
// así el tiempo de respuesta no revela si el usuario existe.
export async function verificarPassword(password, guardado) {
  if (!guardado) {
    hashFalso ??= await hashPassword('contraseña-falsa');
    await verificarPassword(password, hashFalso);
    return false;
  }

  const [esquema, n, r, p, sal, hash] = String(guardado).split('$');

  if (esquema !== 'scrypt' || !sal || !hash) return false;

  const esperado = Buffer.from(hash, 'base64');
  const calculado = await scryptAsync(
    password,
    Buffer.from(sal, 'base64'),
    esperado.length,
    { N: Number(n), r: Number(r), p: Number(p) }
  );

  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

// ---------- Sesión (cookie firmada, sin estado) ----------
function secreto() {
  const valor = process.env.SESSION_SECRET;

  if (!valor || valor.length < 32) {
    throw new Error('SESSION_SECRET no configurada (mínimo 32 caracteres)');
  }

  return valor;
}

const firmar = (texto) =>
  createHmac('sha256', secreto()).update(texto).digest('base64url');

export function crearToken(admin) {
  const datos = Buffer.from(
    JSON.stringify({
      id: admin.id,
      exp: Math.floor(Date.now() / 1000) + DURACION_SEGUNDOS
    })
  ).toString('base64url');

  return `${datos}.${firmar(datos)}`;
}

function leerToken(token) {
  if (!token || !token.includes('.')) return null;

  const [datos, firma] = token.split('.');
  const esperada = firmar(datos);

  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);

  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const contenido = JSON.parse(Buffer.from(datos, 'base64url').toString());

    return contenido.exp > Math.floor(Date.now() / 1000) ? contenido : null;
  } catch {
    return null;
  }
}

const segura = () =>
  ['production', 'preview'].includes(process.env.VERCEL_ENV || '') ? '; Secure' : '';

export const cookieSesion = (token) =>
  `${NOMBRE_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${DURACION_SEGUNDOS}${segura()}`;

export const cookieBorrada = () =>
  `${NOMBRE_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${segura()}`;

function leerCookie(req, nombre) {
  const cabecera = req.headers.cookie || '';

  for (const parte of cabecera.split(';')) {
    const [clave, ...resto] = parte.trim().split('=');

    if (clave === nombre) return resto.join('=');
  }

  return null;
}

// Devuelve el admin de la sesión (verificando que siga existiendo) o null.
export async function adminActual(req) {
  const datos = leerToken(leerCookie(req, NOMBRE_COOKIE));

  if (!datos) return null;

  const filas = await consultar(
    'select id, usuario, nombre from admins where id = $1',
    [datos.id]
  );

  return filas[0] || null;
}

export async function exigirAdmin(req) {
  const admin = await adminActual(req);

  if (!admin) throw new ErrorHttp(401, 'Necesitás iniciar sesión');

  return admin;
}

export const normalizarUsuario = (valor) =>
  typeof valor === 'string' ? valor.trim().toLowerCase() : '';

export const usuarioValido = (usuario) => /^[a-z0-9._-]{3,32}$/.test(usuario);

export function validarPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw new ErrorHttp(400, 'La contraseña debe tener al menos 8 caracteres');
  }

  if (password.length > 200) {
    throw new ErrorHttp(400, 'La contraseña es demasiado larga');
  }
}
