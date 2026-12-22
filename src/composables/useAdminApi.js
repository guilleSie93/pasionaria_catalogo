// Cliente mínimo para la API (/api/...). Lanza un Error con .status si la respuesta no es 2xx.
export async function api(ruta, { method = 'GET', body } = {}) {
  const respuesta = await fetch(`/api${ruta}`, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  let datos = null;

  try {
    datos = await respuesta.json();
  } catch {
    // Respuesta sin cuerpo JSON.
  }

  if (!respuesta.ok) {
    const error = new Error(datos?.error || `Error ${respuesta.status}`);
    error.status = respuesta.status;
    throw error;
  }

  return datos;
}

export const consulta = (params) => {
  const limpio = Object.fromEntries(
    Object.entries(params).filter(([, valor]) => valor !== '' && valor != null)
  );
  const texto = new URLSearchParams(limpio).toString();

  return texto ? `?${texto}` : '';
};
