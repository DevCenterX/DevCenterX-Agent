import { authenticateFirebaseRequest, checkRate, guardJsonBody, isSafeJsonSchema, requestId, setApiCors, setRateHeaders } from '../lib/api-security.js';

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent';
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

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
  const rate = checkRate(request, 'generator:' + auth.user.uid, 20, 60000);
  setRateHeaders(response, rate);
  if (!rate.allowed) {
    return response.status(429).json({ error: 'Has solicitado demasiadas generaciones. Espera un momento.', requestId: id });
  }
  const guard = guardJsonBody(request, 512000);
  if (!guard.ok) return response.status(guard.status).json({ error: guard.error, requestId: id });

  const body = request.body || {};
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const mode = body.mode || 'chat';
  const history = body.conversationHistory || [];
  const schema = body.schema;
  if (!message) return response.status(400).json({ error: 'Escribe una instrucción para continuar.' });
  if (message.length > 40000) return response.status(413).json({ error: 'La instrucción supera el tamaño permitido.' });
  if (!['chat', 'programar', 'docs'].includes(mode)) return response.status(400).json({ error: 'Modo de generación no válido.' });
  if (!Array.isArray(history) || history.length > 40) return response.status(400).json({ error: 'El historial de conversación no es válido.' });
  if (schema !== undefined && (!isPlainObject(schema) || !isSafeJsonSchema(schema) || Buffer.byteLength(JSON.stringify(schema), 'utf8') > 16000)) {
    return response.status(400).json({ error: 'El esquema de respuesta no es válido.' });
  }

  const safeHistory = [];
  let historyBytes = 0;
  if (mode === 'chat') {
    for (const item of history) {
      if (!isPlainObject(item) || typeof item.content !== 'string' ||
          item.content.length > 20000 || !['user', 'model', 'assistant'].includes(item.role)) {
        return response.status(400).json({ error: 'El historial contiene un mensaje no válido.' });
      }
      historyBytes += Buffer.byteLength(item.content, 'utf8');
      safeHistory.push({ role: item.role === 'user' ? 'user' : 'model', parts: [{ text: item.content }] });
    }
  }
  if (historyBytes > 250000) return response.status(413).json({ error: 'El historial es demasiado grande.' });
  const apiKey = process.env.GEMINI_API_PG;
  if (!apiKey) return response.status(503).json({ error: 'Configura tu modelo en Ajustes → Tu modelo de IA. Puedes usar una clave gratuita de Gemini, Groq u OpenRouter, o Ollama en tu computadora.' });

  const requiresCode = mode === 'programar';
  const systemMessage = requiresCode ? [
    'Eres un experto generador de aplicaciones web.',
    'Responde únicamente con JSON válido, sin markdown ni bloques de código.',
    'El objeto debe contener html, css, js, message, svgIcon y appName.',
    'html debe contener solo el contenido del body, sin etiquetas html, head ni body.',
    'css debe ser independiente. js debe ser funcional y no incluir dependencias inesperadas.',
    'No incluyas secretos, claves privadas ni credenciales en el resultado.',
  ].join('\n') : '';

  const contents = safeHistory.concat([{ role: 'user', parts: [{ text: systemMessage ? systemMessage + '\n\n' + message : message }] }]);
  const generationConfig = { temperature: requiresCode ? 0.35 : 0.7, maxOutputTokens: requiresCode ? 8192 : 4096 };
  if (requiresCode) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = {
      type: 'object',
      properties: {
        html: { type: 'string' }, css: { type: 'string' }, js: { type: 'string' },
        message: { type: 'string' }, svgIcon: { type: 'string' }, appName: { type: 'string' },
      },
      required: ['html', 'css', 'js', 'message', 'svgIcon', 'appName'],
    };
  } else if (schema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = schema;
  }

  try {
    const geminiResponse = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      body: JSON.stringify({ contents, generationConfig }),
      signal: AbortSignal.timeout(28000),
    });
    if (!geminiResponse.ok) {
      const status = geminiResponse.status === 429 ? 429 : 502;
      return response.status(status).json({
        error: status === 429 ? 'El proveedor de IA alcanzó su límite temporal. Inténtalo más tarde.' : 'El proveedor de IA no pudo completar la generación.',
      });
    }
    const data = await geminiResponse.json();
    const reply = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '';
    if (!reply) return response.status(502).json({ error: 'El proveedor no devolvió contenido.' });
    return response.status(200).json({ success: true, reply });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return response.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'La generación excedió el tiempo permitido.' : 'No fue posible conectar con el proveedor de IA.',
    });
  }
}
