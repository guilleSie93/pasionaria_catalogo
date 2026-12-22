import { neon } from '@neondatabase/serverless';

let cliente = null;

// Solo para tests: reemplaza la conexión real por una base en memoria.
export function usarCliente(fn) {
  cliente = fn;
}

function obtenerCliente() {
  if (cliente) return cliente;

  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (!url) {
    throw new Error('Falta la variable de entorno DATABASE_URL');
  }

  const sql = neon(url);
  cliente = (texto, params = []) => sql.query(texto, params);

  return cliente;
}

// Ejecuta una consulta con parámetros ($1, $2...) y devuelve un array de filas.
export const consultar = (texto, params = []) => obtenerCliente()(texto, params);
