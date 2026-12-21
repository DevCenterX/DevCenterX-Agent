import { authenticateFirebaseRequest, buildProjectSlug, checkRate, guardJsonBody, logEvent, ownerHash, requestId, setApiCors, setRateHeaders, validateDeploymentContent, validateDeploymentFiles } from '../lib/api-security.js';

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
  const rate = checkRate(request, 'deploy:' + auth.user.uid, 6, 60000);
  setRateHeaders(response, rate);
  if (!rate.allowed) {
    return response.status(429).json({ error: 'Has iniciado demasiados despliegues. Espera un momento.', requestId: id });
  }
  const guard = guardJsonBody(request, 4500000);
  if (!guard.ok) return response.status(guard.status).json({ error: guard.error, requestId: id });

  const body = request.body || {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 120) return response.status(400).json({ error: 'El nombre del proyecto no es válido.' });
  const fileValidation = validateDeploymentFiles(body.files);
  if (!fileValidation.valid) return response.status(400).json({ error: fileValidation.error });
  const contentValidation = validateDeploymentContent(body.files);
  if (!contentValidation.valid) return response.status(400).json({ error: contentValidation.error });
  if (body.target !== undefined && !['preview', 'production'].includes(body.target)) {
    return response.status(400).json({ error: 'Entorno de despliegue no válido.' });
  }
  const token = process.env.VERCEL_TOKEN;
  if (!token) return response.status(503).json({ error: 'El servicio de publicación no está configurado.' });

  const projectSlug = buildProjectSlug(auth.user.uid, name);
  try {
    const vercelResponse = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: projectSlug,
        files: body.files,
        projectSettings: { framework: null },
        target: body.target === 'preview' ? 'preview' : 'production',
        meta: { dcxManaged: 'true', dcxOwnerHash: ownerHash(auth.user.uid), dcxProjectVersion: '2' },
      }),
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(28000),
    });
    let data;
    try { data = await vercelResponse.json(); }
    catch { return response.status(502).json({ error: 'Vercel devolvió una respuesta no válida.' }); }
    if (!vercelResponse.ok) {
      const status = [400, 402, 403, 409, 429].includes(vercelResponse.status) ? vercelResponse.status : 502;
      return response.status(status).json({ error: 'No se pudo crear el despliegue. Inténtalo nuevamente.' });
    }
    logEvent('deploy.created', { requestId: id, projectSlug });
    return response.status(200).json({
      id: data.id || null, url: data.url || null,
      readyState: data.readyState || data.state || 'QUEUED', projectSlug,
    });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return response.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'Vercel tardó demasiado en responder.' : 'No fue posible conectar con Vercel.',
    });
  }
}
