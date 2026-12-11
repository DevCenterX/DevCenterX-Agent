import { allowRate, authenticateFirebaseRequest, isValidGeminiModelUrl, setApiCors } from '../lib/api-security.js';

export default async function handler(request, response) {
  if (!setApiCors(request, response, ['POST'])) return response.status(403).json({ error: 'Origen no permitido.' });
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST, OPTIONS');
    return response.status(405).json({ error: 'Método no permitido.' });
  }

  const auth = await authenticateFirebaseRequest(request);
  if (!auth.user) return response.status(auth.status).json({ error: auth.error });
  if (!allowRate(request, 'chat:' + auth.user.uid, 45, 60000)) {
    return response.status(429).json({ error: 'Has enviado demasiadas solicitudes. Espera un momento.' });
  }

  const body = request.body || {};
  const url = body.url;
  const payload = body.payload;
  const overrideKey = body.apiKey;
  const apiKey = typeof overrideKey === 'string' && overrideKey.trim() ? overrideKey.trim() : process.env.GEMINI_KEY_CHAT;

  if (!apiKey || apiKey.length > 512) return response.status(503).json({ error: 'No hay una clave de Gemini disponible para esta sesión.' });
  if (!isValidGeminiModelUrl(url)) return response.status(400).json({ error: 'URL de modelo no permitida.' });
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      !Array.isArray(payload.contents) || payload.contents.length < 1 || payload.contents.length > 80) {
    return response.status(400).json({ error: 'El contenido de la conversación no es válido.' });
  }

  let payloadSize;
  try { payloadSize = Buffer.byteLength(JSON.stringify(payload), 'utf8'); }
  catch { return response.status(400).json({ error: 'El contenido enviado no se puede procesar.' }); }
  if (payloadSize > 700000) return response.status(413).json({ error: 'La solicitud supera el tamaño permitido.' });

  const targetUrl = new URL(url);
  targetUrl.search = '';
  targetUrl.searchParams.set('key', apiKey);

  try {
    const geminiResponse = await fetch(targetUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(28000),
    });
    const text = await geminiResponse.text();
    if (!geminiResponse.ok) {
      const status = geminiResponse.status === 429 ? 429 : 502;
      return response.status(status).json({
        error: status === 429 ? 'El proveedor de IA alcanzó su límite temporal. Inténtalo más tarde.' : 'El proveedor de IA no pudo completar la solicitud.',
      });
    }
    try { return response.status(200).json(text ? JSON.parse(text) : {}); }
    catch { return response.status(502).json({ error: 'El proveedor devolvió una respuesta no válida.' }); }
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return response.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'La solicitud de IA excedió el tiempo permitido.' : 'No fue posible conectar con el proveedor de IA.',
    });
  }
}
