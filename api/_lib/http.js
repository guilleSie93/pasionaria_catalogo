export class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

export const responder = (res, estado, datos) => res.status(estado).json(datos);

export function metodoNoPermitido(res, permitidos) {
  res.setHeader('Allow', permitidos.join(', '));
  responder(res, 405, { error: 'Método no permitido' });
}

// Captura errores: los ErrorHttp salen con su mensaje, el resto como 500 genérico.
export function envolver(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof ErrorHttp) {
        return responder(res, error.estado, { error: error.message });
      }

      console.error('[api]', req.method, req.url, error);
      responder(res, 500, { error: 'Error interno del servidor' });
    }
  };
}

// Defensa extra contra CSRF en escrituras (además de la cookie SameSite=Lax).
export function validarEscritura(req, { conCuerpo = true } = {}) {
  if (conCuerpo) {
    const tipo = String(req.headers['content-type'] || '');

    if (!tipo.includes('application/json')) {
      throw new ErrorHttp(415, 'Se esperaba contenido JSON');
    }
  }

  const origen = req.headers.origin;

  if (origen) {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    let origenHost;

    try {
      origenHost = new URL(origen).host;
    } catch {
      throw new ErrorHttp(403, 'Origen inválido');
    }

    if (origenHost !== host) {
      throw new ErrorHttp(403, 'Origen no permitido');
    }
  }
}

export function leerCuerpo(req) {
  let cuerpo;

  try {
    cuerpo = req.body;
  } catch {
    throw new ErrorHttp(400, 'JSON inválido');
  }

  if (typeof cuerpo === 'string') {
    try {
      cuerpo = JSON.parse(cuerpo);
    } catch {
      throw new ErrorHttp(400, 'JSON inválido');
    }
  }

  return cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
}
