import { cookieBorrada } from '../_lib/auth.js';
import { envolver, responder, metodoNoPermitido, validarEscritura } from '../_lib/http.js';

export default envolver(async (req, res) => {
  if (req.method !== 'POST') return metodoNoPermitido(res, ['POST']);

  validarEscritura(req, { conCuerpo: false });

  res.setHeader('Set-Cookie', cookieBorrada());
  responder(res, 200, { ok: true });
});
