import { authenticateFirebaseRequest, checkRate, guardJsonBody, isAllowedGeminiModelUrl, logEvent, requestId, sanitizeGeminiPayload, setApiCors, setRateHeaders } from '../lib/api-security.js';

export default async function handler(request, response) {
  const id = requestId(request, response);
  if (!setApiCors(request, response, ['POST'])) return response.status(403).json({ error: 'Origen no permitido.' });
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST, OPTIONS');
    return response.status(405).json({ error: 'Método no permitido.' });
  }

  const auth = await authenticateFirebaseRequest(request);
  if (!auth.user) return response.status(auth.status).json({ error: auth.error });
  const rate = checkRate(request, 'chat:' + auth.user.uid, 45, 60000);
  setRateHeaders(response, rate);
  if (!rate.allowed) {
    return response.status(429).json({ error: 'Has enviado demasiadas solicitudes. Espera un momento.', requestId: id });
  }
  const guard = guardJsonBody(request, 512000);
  if (!guard.ok) return response.status(guard.status).json({ error: guard.error, requestId: id });

  const body = request.body || {};
  const url = body.url;
  const payload = body.payload;
  const overrideKey = body.apiKey;
  const apiKey = typeof overrideKey === 'string' && overrideKey.trim() ? overrideKey.trim() : process.env.GEMINI_KEY_CHAT;

  if (!apiKey || apiKey.length > 512) return response.status(503).json({ error: 'Configura tu modelo en Ajustes → Tu modelo de IA. Puedes usar una clave gratuita de Gemini, Groq u OpenRouter, o Ollama en tu computadora.' });
  if (!isAllowedGeminiModelUrl(url)) return response.status(400).json({ error: 'Ese modelo no esta en el respaldo del servidor. Usa tu propio modelo en Ajustes.' });
  const safePayload = sanitizeGeminiPayload(payload);
  if (!safePayload) {
    return response.status(400).json({ error: 'El contenido de la conversación no es válido.' });
  }

  const targetUrl = new URL(url);
  targetUrl.search = '';

  try {
    const geminiResponse = await fetch(targetUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      body: JSON.stringify(safePayload),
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
