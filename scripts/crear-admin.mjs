// Crea (o actualiza la contraseña de) un administrador.
// Uso:  DATABASE_URL="postgres://..." node scripts/crear-admin.mjs <usuario> <contraseña> [nombre]
import { neon } from '@neondatabase/serverless';
import { hashPassword, normalizarUsuario, usuarioValido } from '../api/_lib/auth.js';

const [, , usuarioCrudo, password, nombre] = process.argv;
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

if (!url || !usuarioCrudo || !password) {
  console.error('Uso: DATABASE_URL=... node scripts/crear-admin.mjs <usuario> <contraseña> [nombre]');
  process.exit(1);
}

const usuario = normalizarUsuario(usuarioCrudo);

if (!usuarioValido(usuario)) {
  console.error('Usuario inválido: 3 a 32 caracteres (letras, números, . _ -).');
  process.exit(1);
}

if (password.length < 8) {
  console.error('La contraseña debe tener al menos 8 caracteres.');
  process.exit(1);
}

const sql = neon(url);

await sql.query(
  `insert into admins (usuario, nombre, password_hash) values ($1, $2, $3)
   on conflict (usuario) do update set password_hash = excluded.password_hash`,
  [usuario, nombre || null, await hashPassword(password)]
);

console.log(`Administrador "${usuario}" listo.`);
