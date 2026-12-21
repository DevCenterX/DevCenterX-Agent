import { authenticateFirebaseRequest, checkRate, isOwnedProjectSlug, logEvent, ownerHash, requestId, setApiCors, setRateHeaders } from '../lib/api-security.js';

export default async function handler(request, response) {
  const id = requestId(request, response);
  if (!setApiCors(request, response, ['DELETE'])) return response.status(403).json({ error: 'Origen no permitido.' });
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'DELETE') {
    response.setHeader('Allow', 'DELETE, OPTIONS');
    return response.status(405).json({ error: 'Método no permitido.' });
  }
  const auth = await authenticateFirebaseRequest(request);
  if (!auth.user) return response.status(auth.status).json({ error: auth.error });
  const rate = checkRate(request, 'delete-project:' + auth.user.uid, 5, 60000);
  setRateHeaders(response, rate);
  if (!rate.allowed) {
    return response.status(429).json({ error: 'Has realizado demasiadas eliminaciones. Espera un momento.', requestId: id });
  }
  const slug = typeof request.query?.slug === 'string' ? request.query.slug : '';
  if (!isOwnedProjectSlug(auth.user.uid, slug)) {
    return response.status(403).json({ error: 'Solo puedes eliminar proyectos creados desde tu propia cuenta en esta versión.' });
  }
  const token = process.env.VERCEL_TOKEN;
  if (!token) return response.status(503).json({ error: 'El servicio de publicación no está configurado.' });

  try {
    const projectUrl = 'https://api.vercel.com/v9/projects/' + encodeURIComponent(slug);
    const projectResponse = await fetch(projectUrl, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    if (projectResponse.status === 404) return response.status(404).json({ error: 'El proyecto ya no existe.' });
    if (!projectResponse.ok) return response.status(502).json({ error: 'No se pudo verificar el proyecto en Vercel.' });
    const project = await projectResponse.json();
    if (project?.name !== slug) return response.status(404).json({ error: 'El proyecto no coincide con el identificador solicitado.' });
    const meta = project?.latestDeployments?.[0]?.meta || project?.meta || {};
    if (meta.dcxOwnerHash && meta.dcxOwnerHash !== ownerHash(auth.user.uid)) {
      return response.status(403).json({ error: 'Ese proyecto pertenece a otra cuenta.' });
    }

    const deleteResponse = await fetch(projectUrl, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    if (deleteResponse.status === 204 || deleteResponse.ok) return response.status(200).json({ success: true });
    if (deleteResponse.status === 404) return response.status(404).json({ error: 'El proyecto ya no existe.' });
    return response.status(502).json({ error: 'Vercel no pudo eliminar el proyecto.' });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return response.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'La eliminación tardó demasiado.' : 'No fue posible conectar con Vercel.',
    });
  }
}
