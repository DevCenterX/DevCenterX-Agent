import {
  authenticateFirebaseRequest, checkRate, clearSessionCookieHeader,
  createSessionCookieValue, hasCsrfHeader, logEvent, requestId,
  sessionCookieHeader, setApiCors, setRateHeaders,
} from '../lib/api-security.js';

/**
 * Sesión con cookie segura.
 * POST: cambia el token de Firebase por cookie __Host- HttpOnly
 *       (Secure, SameSite=Strict, 12 h). JavaScript no puede leerla.
 * DELETE: cierra la sesión borrando la cookie.
 */
export default async function handler(request, response) {
  const id = requestId(request, response);
  if (!setApiCors(request, response, ['POST', 'DELETE'])) {
    return response.status(403).json({ error: 'Origen no permitido.', requestId: id });
  }
  if (request.method === 'OPTIONS') return response.status(204).end();

  if (request.method === 'DELETE') {
    if (!hasCsrfHeader(request)) {
      return response.status(403).json({ error: 'Falta la cabecera de seguridad.', requestId: id });
    }
    response.setHeader('Set-Cookie', clearSessionCookieHeader());
    logEvent('session.closed', { requestId: id });
    return response.status(200).json({ success: true });
  }

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST, DELETE, OPTIONS');
    return response.status(405).json({ error: 'Método no permitido.', requestId: id });
  }
  if (!hasCsrfHeader(request)) {
    return response.status(403).json({ error: 'Falta la cabecera de seguridad.', requestId: id });
  }

  const ip = String(request.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const rate = checkRate(request, 'session:' + ip, 30, 60000);
  setRateHeaders(response, rate);
  if (!rate.allowed) {
    return response.status(429).json({ error: 'Demasiados intentos. Espera un momento.', requestId: id });
  }

  const auth = await authenticateFirebaseRequest(request);
  if (!auth.user) return response.status(auth.status).json({ error: auth.error, requestId: id });

  const value = createSessionCookieValue(auth.user.uid);
  if (!value) {
    return response.status(503).json({
      error: 'La sesión con cookie no está configurada en el servidor.',
      requestId: id,
    });
  }
  response.setHeader('Set-Cookie', sessionCookieHeader(value));
  logEvent('session.created', { requestId: id });
  return response.status(200).json({ success: true, maxAge: 43200 });
}
