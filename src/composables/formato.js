const ZONA = 'America/Argentina/Buenos_Aires';

export const moneda = (valor) =>
  Number(valor ?? 0).toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  });

export const fechaHora = (iso) =>
  iso
    ? new Intl.DateTimeFormat('es-AR', {
        timeZone: ZONA,
        dateStyle: 'short',
        timeStyle: 'short'
      }).format(new Date(iso))
    : '';

export const cantidadTexto = (cantidad, presentacion) =>
  `${Number(cantidad).toLocaleString('es-AR', { maximumFractionDigits: 2 })} ${
    String(presentacion || '').toLowerCase().startsWith('kg') ? 'kg' : 'u.'
  }`;

export const ETIQUETAS_ESTADO = {
  nuevo: 'Nuevo',
  confirmado: 'Confirmado',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

export const ETIQUETAS_CANAL = {
  minorista: 'Minorista',
  mayorista: 'Mayorista'
};

// Quita tildes y mayúsculas para comparar textos.
export const sinTildes = (valor) =>
  String(valor ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
