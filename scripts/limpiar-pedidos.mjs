// Borra TODOS los pedidos y pedidos a proveedor. No toca los administradores.
// Ver qué hay:  node --env-file=.env.local scripts/limpiar-pedidos.mjs
// Borrar:       node --env-file=.env.local scripts/limpiar-pedidos.mjs --borrar
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

if (!url) {
  console.error('Falta DATABASE_URL en .env.local.');
  process.exit(1);
}

const sql = neon(url);
const pedidos = await sql.query('select codigo, cliente_nombre, creado_en from pedidos order by id');
const [{ n }] = await sql.query('select count(*)::int as n from pedidos_proveedor');

for (const p of pedidos) {
  console.log(`${p.codigo}  ${new Date(p.creado_en).toLocaleString('es-AR')}  ${p.cliente_nombre}`);
}
console.log(`\n${pedidos.length} pedidos y ${n} pedidos a proveedor.`);

if (process.argv.includes('--borrar')) {
  // "restart identity" hace que la numeración vuelva a PAS-00001 y PROV-00001.
  await sql.query('truncate pedido_items, pedidos, pedidos_proveedor restart identity');
  console.log('Borrados. La numeración vuelve a empezar de 00001.');
} else {
  console.log('No se borró nada. Para borrarlos, agregá --borrar al final.');
}
