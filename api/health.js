import { requestId, setApiCors } from '../lib/api-security.js';

/** Salud del backend: sin datos sensibles, solo estado y configuración presente. */
export default function handler(request, response) {
  const id = requestId(request, response);
  if (!setApiCors(request, response, ['GET'])) {
    return response.status(403).json({ error: 'Origen no permitido.', requestId: id });
  }
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET, OPTIONS');
    return response.status(405).json({ error: 'Método no permitido.', requestId: id });
  }
  return response.status(200).json({
    ok: true,
    service: 'devcenterx-agent',
    time: new Date().toISOString(),
    features: {
      sessionCookie: Boolean(process.env.SESSION_SECRET || process.env.VERCEL_TOKEN),
      publish: Boolean(process.env.VERCEL_TOKEN),
      aiFallback: Boolean(process.env.GEMINI_API_PG || process.env.GEMINI_KEY_CHAT),
    },
  });
}
