// Crea las tablas en la base de datos.
// Uso:  DATABASE_URL="postgres://..." node scripts/migrar.mjs
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

if (!url) {
  console.error('Falta DATABASE_URL (copiala desde Vercel > Storage > tu base > .env.local).');
  process.exit(1);
}

const sql = neon(url);
const esquema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');

// Quita comentarios de línea y separa por ";".
const sentencias = esquema
  .split('\n')
  .filter((linea) => !linea.trim().startsWith('--'))
  .join('\n')
  .split(/;\s*(?:\n|$)/)
  .map((s) => s.trim())
  .filter(Boolean);

for (const sentencia of sentencias) {
  await sql.query(sentencia);
}

console.log(`Listo: ${sentencias.length} sentencias ejecutadas.`);
