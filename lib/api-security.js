import { createHash, createPublicKey, verify } from 'node:crypto';

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'devcenter-agent-48c86';
const FIREBASE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const RATE_BUCKETS = globalThis.__dcxApiRateBuckets || (globalThis.__dcxApiRateBuckets = new Map());
let certCache = { keys: null, expiresAt: 0, pending: null };

const FIXED_ORIGINS = new Set([
  'https://devcenterx-agent.vercel.app',
  'https://devcenterx.com',
]);

export function isAllowedOrigin(rawOrigin, nodeEnv = process.env.NODE_ENV) {
  if (!rawOrigin) return true;
  let parsed;
  try { parsed = new URL(rawOrigin); } catch { return false; }

  const host = parsed.hostname.toLowerCase();
  const isLocalDevelopmentHttp =
    parsed.protocol === 'http:' &&
    nodeEnv !== 'production' &&
    (host === 'localhost' || host === '127.0.0.1');

  if (parsed.protocol !== 'https:' && !isLocalDevelopmentHttp) return false;
  if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) return false;
  if (FIXED_ORIGINS.has(parsed.origin)) return true;
  if (/^devcenterx-agent-[a-z0-9-]+-devcenterx\.vercel\.app$/.test(host)) return true;
  if (isLocalDevelopmentHttp) return true;
  return false;
}

export function setApiCors(req, res, methods = ['POST']) {
  const origin = req.headers?.origin;
  if (origin && !isAllowedOrigin(origin)) return false;
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', [...methods, 'OPTIONS'].join(', '));
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  return true;
}

async function getFirebaseSigningKeys(forceRefresh = false) {
  if (!forceRefresh && certCache.keys && Date.now() < certCache.expiresAt) return certCache.keys;
  if (!forceRefresh && certCache.pending) return certCache.pending;

  certCache.pending = (async () => {
    const response = await fetch(FIREBASE_CERTS_URL, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Firebase signing certificates unavailable');
    const keys = await response.json();
    const cacheControl = response.headers.get('cache-control') || '';
    const maxAge = Number((cacheControl.match(/max-age=(\d+)/i) || [])[1] || 3600);
    certCache = {
      keys,
      expiresAt: Date.now() + Math.min(Math.max(maxAge, 60), 21600) * 1000,
      pending: null,
    };
    return keys;
  })();

  try {
    return await certCache.pending;
  } finally {
    certCache.pending = null;
  }
}

function decodeBase64Url(value) {
  return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

async function verifyFirebaseIdToken(idToken) {
  if (typeof idToken !== 'string' || idToken.length > 8192) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  let header;
  let claims;
  try {
    header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8'));
    claims = JSON.parse(decodeBase64Url(parts[1]).toString('utf8'));
  } catch {
    return null;
  }

  if (header?.alg !== 'RS256' || typeof header.kid !== 'string') return null;
  if (claims?.aud !== FIREBASE_PROJECT_ID ||
      claims?.iss !== 'https://securetoken.google.com/' + FIREBASE_PROJECT_ID ||
      typeof claims?.sub !== 'string' || !claims.sub || claims.sub.length > 128) return null;

  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(claims.exp) || claims.exp <= now ||
      !Number.isFinite(claims.iat) || claims.iat > now + 60 ||
      !Number.isFinite(claims.auth_time) || claims.auth_time > now + 60) return null;

  let keys;
  try {
    keys = await getFirebaseSigningKeys();
  } catch {
    return { serviceUnavailable: true };
  }

  let certificate = keys[header.kid];
  if (!certificate) {
    try {
      keys = await getFirebaseSigningKeys(true);
      certificate = keys[header.kid];
    } catch {
      return { serviceUnavailable: true };
    }
  }
  if (!certificate) return null;

  try {
    const publicKey = createPublicKey(certificate);
    const signature = decodeBase64Url(parts[2]);
    const signedContent = Buffer.from(parts[0] + '.' + parts[1], 'utf8');
    if (!verify('RSA-SHA256', signedContent, publicKey, signature)) return null;
  } catch {
    return null;
  }

  return { uid: claims.sub, email: typeof claims.email === 'string' ? claims.email : '' };
}

export async function authenticateFirebaseRequest(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(header));
  const idToken = match?.[1]?.trim();
  if (!idToken) return { user: null, status: 401, error: 'Se requiere una sesión válida. Inicia sesión nuevamente.' };

  const user = await verifyFirebaseIdToken(idToken);
  if (user?.serviceUnavailable) {
    return { user: null, status: 503, error: 'El servicio de autenticación no está disponible temporalmente.' };
  }
  if (!user) return { user: null, status: 401, error: 'La sesión es inválida o ha caducado. Inicia sesión nuevamente.' };
  return { user, status: 200, error: null };
}

export function allowRate(req, key, limit = 30, windowMs = 60000) {
  const now = Date.now();
  const id = String(key || req?.headers?.['x-forwarded-for'] || 'anonymous');
  let bucket = RATE_BUCKETS.get(id);
  if (!bucket || now - bucket.startedAt >= windowMs) {
    bucket = { startedAt: now, count: 0 };
    RATE_BUCKETS.set(id, bucket);
  }
  bucket.count += 1;
  if (RATE_BUCKETS.size > 5000) {
    for (const [bucketId, value] of RATE_BUCKETS) {
      if (now - value.startedAt >= windowMs * 2) RATE_BUCKETS.delete(bucketId);
    }
  }
  return bucket.count <= limit;
}

export function ownerHash(uid) {
  return createHash('sha256').update(String(uid)).digest('hex').slice(0, 16);
}

export function buildProjectSlug(uid, requestedName) {
  const base = String(requestedName || 'app')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 31) || 'app';
  return 'dcx-' + ownerHash(uid) + '-' + base;
}

export function isOwnedProjectSlug(uid, slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9-]{8,52}$/.test(slug)) return false;
  return slug.startsWith('dcx-' + ownerHash(uid) + '-');
}

export function validateDeploymentFiles(files) {
  if (!Array.isArray(files) || files.length < 1 || files.length > 20) {
    return { valid: false, error: 'El proyecto debe contener entre 1 y 20 archivos.' };
  }

  const seen = new Set();
  let totalBytes = 0;
  const allowedExtensions = new Set([
    '.html', '.htm', '.css', '.js', '.mjs', '.svg', '.png', '.jpg', '.jpeg',
    '.webp', '.gif', '.ico', '.json', '.txt', '.woff', '.woff2',
  ]);
  const blockedNames = new Set([
    '.env', '.env.local', '.gitignore', 'vercel.json', 'now.json',
    'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock',
  ]);

  for (const item of files) {
    if (!item || typeof item !== 'object') return { valid: false, error: 'Se encontró un archivo inválido.' };
    const file = typeof item.file === 'string' ? item.file : '';
    const data = typeof item.data === 'string' ? item.data : null;
    const encoding = item.encoding || 'utf-8';
    if (!file || file.length > 160 || data === null) {
      return { valid: false, error: 'Cada archivo necesita una ruta y contenido válidos.' };
    }
    if (file.startsWith('/') || file.includes('\\') || file.includes('\0')) {
      return { valid: false, error: 'La ruta de un archivo no es válida.' };
    }

    const segments = file.split('/');
    if (segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.startsWith('.'))) {
      return { valid: false, error: 'No se permiten rutas ocultas ni rutas fuera del proyecto.' };
    }
    const lower = file.toLowerCase();
    const basename = segments[segments.length - 1];
    const dot = basename.lastIndexOf('.');
    const extension = dot >= 0 ? basename.slice(dot) : '';
    if (blockedNames.has(basename.toLowerCase()) || /^(api|functions|\.vercel)(\/|$)/i.test(file)) {
      return { valid: false, error: 'El proyecto solo puede publicar archivos estáticos.' };
    }
    if (!allowedExtensions.has(extension)) return { valid: false, error: 'Tipo de archivo no permitido: ' + extension };
    if (seen.has(lower)) return { valid: false, error: 'Hay rutas de archivo duplicadas.' };
    seen.add(lower);

    if (encoding !== 'utf-8' && encoding !== 'base64') return { valid: false, error: 'Codificación de archivo no permitida.' };
    if (encoding === 'base64' && !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)) {
      return { valid: false, error: 'El contenido base64 de un archivo no es válido.' };
    }

    const size = encoding === 'base64' ? Buffer.from(data, 'base64').byteLength : Buffer.byteLength(data, 'utf8');
    if (size > 1500000) return { valid: false, error: 'Cada archivo debe ocupar como máximo 1.5 MB.' };
    totalBytes += size;
    if (totalBytes > 3500000) return { valid: false, error: 'El proyecto supera el límite total de 3.5 MB.' };
  }

  return { valid: true, error: null, totalBytes };
}

export function isValidGeminiModelUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length > 500) return false;
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'https:' &&
      url.hostname === 'generativelanguage.googleapis.com' &&
      !url.username && !url.password &&
      /^\/v1beta\/models\/[A-Za-z0-9._-]+:generateContent$/.test(url.pathname) &&
      !url.hash;
  } catch {
    return false;
  }
}

const ALLOWED_GEMINI_MODELS = new Set(['gemini-3.8-flash', 'gemini-3.5-flash-lite']);

/**
 * El respaldo del servidor solo puede usar modelos conocidos y baratos.
 * Con su propia clave (BYOK) el usuario usa el modelo que quiera, directo
 * con su proveedor, sin pasar por este servidor.
 */
export function isAllowedGeminiModelUrl(rawUrl) {
  if (!isValidGeminiModelUrl(rawUrl)) return false;
  const match = /\/models\/([A-Za-z0-9._-]+):generateContent$/.exec(new URL(rawUrl).pathname);
  return Boolean(match && ALLOWED_GEMINI_MODELS.has(match[1]));
}

/**
 * Reconstruye el payload de Gemini desde cero: solo texto, sin tools,
 * sin fileData/inlineData (SSRF y abuso de cuota), sin safetySettings
 * del cliente y con la salida acotada.
 */
export function sanitizeGeminiPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  if (!Array.isArray(payload.contents) || payload.contents.length < 1 || payload.contents.length > 80) return null;

  const contents = [];
  let totalChars = 0;
  for (const item of payload.contents) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    if (item.role !== undefined && !['user', 'model'].includes(item.role)) return null;
    if (!Array.isArray(item.parts) || item.parts.length < 1 || item.parts.length > 8) return null;
    const parts = [];
    for (const part of item.parts) {
      if (!part || typeof part !== 'object' || typeof part.text !== 'string') return null;
      if (part.text.length > 120000) return null;
      totalChars += part.text.length;
      if (totalChars > 400000) return null;
      parts.push({ text: part.text });
    }
    contents.push({ role: item.role === 'model' ? 'model' : 'user', parts });
  }

  const rawConfig = payload.generationConfig && typeof payload.generationConfig === 'object'
    ? payload.generationConfig : {};
  const generationConfig = {};
  if (Number.isFinite(rawConfig.temperature)) {
    generationConfig.temperature = Math.min(Math.max(rawConfig.temperature, 0), 2);
  }
  if (Number.isFinite(rawConfig.topP)) generationConfig.topP = Math.min(Math.max(rawConfig.topP, 0), 1);
  if (Number.isFinite(rawConfig.topK)) generationConfig.topK = Math.min(Math.max(Math.round(rawConfig.topK), 1), 100);
  generationConfig.maxOutputTokens = Number.isFinite(rawConfig.maxOutputTokens)
    ? Math.min(Math.max(Math.round(rawConfig.maxOutputTokens), 1), 32768)
    : 8192;
  if (rawConfig.responseMimeType === 'application/json') {
    generationConfig.responseMimeType = 'application/json';
  }
  return { contents, generationConfig };
}

/** Esquema JSON seguro: profundidad, tamano y claves peligrosas acotados. */
export function isSafeJsonSchema(schema, depth = 0) {
  if (depth > 8) return false;
  if (schema === null || typeof schema !== 'object') return typeof schema !== 'function';
  if (Array.isArray(schema)) {
    return schema.length <= 64 && schema.every((item) => isSafeJsonSchema(item, depth + 1));
  }
  const entries = Object.entries(schema);
  if (entries.length > 64) return false;
  return entries.every(([key, value]) =>
    !['__proto__', 'constructor', 'prototype'].includes(key) &&
    key.length <= 128 &&
    isSafeJsonSchema(value, depth + 1));
}

const IMPERSONATED_BRANDS = [
  'paypal', 'microsoft', 'outlook', 'google', 'gmail', 'facebook', 'instagram',
  'whatsapp', 'netflix', 'amazon', 'apple id', 'icloud', 'binance', 'coinbase',
  'bbva', 'santander', 'banamex', 'banorte', 'hsbc', 'mercado pago', 'mercadopago',
];

/**
 * Publicar usa la cuenta de Vercel del operador: se bloquea lo evidente
 * (suplantacion con campo de contrasena, mineros en el navegador).
 * No sustituye la moderacion; reduce el abuso automatizado.
 */
export function validateDeploymentContent(files) {
  for (const item of files || []) {
    if (!item || typeof item.data !== 'string' || item.encoding === 'base64') continue;
    const text = item.data.toLowerCase();
    if (/coinhive|cryptonight|webminer|miner\.start|stratum\+tcp/.test(text)) {
      return { valid: false, error: 'No se pueden publicar mineros de criptomonedas en el navegador.' };
    }
    const hasPasswordField = /type\s*=\s*["']password["']/.test(text);
    if (hasPasswordField && IMPERSONATED_BRANDS.some((brand) => text.includes(brand))) {
      return { valid: false, error: 'No se pueden publicar paginas que suplanten marcas conocidas con campos de contrasena.' };
    }
  }
  return { valid: true, error: null };
}
