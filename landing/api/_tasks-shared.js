import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const STATE_KEY = "dcx:task-board:state:v1";
const COOKIE_NAME = "dcx_tasks_session";
const SESSION_TTL = 12 * 60 * 60;
const EMPTY_STATE = () => ({ version: 1, updatedAt: Date.now(), tasks: [], agent: { lastSeen: null, version: null, hostname: null } });

export function reply(res, status, data, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
  for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  if (data === null || data === undefined) return res.end();
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

export function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    if (req.body.length > 65536) return null;
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function sameOrigin(req) {
  const origin = req.headers.origin, host = req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host && parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function cookieValue(req, name) {
  for (const item of String(req.headers.cookie || "").split(";")) {
    const index = item.indexOf("=");
    if (index >= 0 && item.slice(0, index).trim() === name) {
      try { return decodeURIComponent(item.slice(index + 1).trim()); } catch { return ""; }
    }
  }
  return "";
}

export function verifyAdmin(req) {
  const secret = process.env.TASKS_SESSION_SECRET;
  if (!secret) return false;
  const parts = cookieValue(req, COOKIE_NAME).split(".");
  if (parts.length !== 3) return false;
  const [expiry, nonce, signature] = parts;
  if (!/^\d+$/.test(expiry) || Number(expiry) < Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac("sha256", secret).update(expiry + "." + nonce).digest("base64url");
  return safeEqual(signature, expected);
}

export function issueSessionCookie() {
  const secret = process.env.TASKS_SESSION_SECRET;
  if (!secret) throw new Error("TASKS_SESSION_SECRET no está configurado");
  const expiry = String(Math.floor(Date.now() / 1000) + SESSION_TTL);
  const nonce = randomBytes(18).toString("base64url");
  const payload = expiry + "." + nonce;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return COOKIE_NAME + "=" + encodeURIComponent(payload + "." + signature) + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + SESSION_TTL;
}

export function clearSessionCookie() {
  return COOKIE_NAME + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}

export function verifyAgent(req) {
  const configured = process.env.TASKS_AGENT_TOKEN;
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return Boolean(configured && safeEqual(token, configured));
}

export function requireAdmin(req, res) {
  if (!verifyAdmin(req)) { reply(res, 401, { error: "Inicia sesión para ver las tareas." }); return false; }
  return true;
}

export function requireAgent(req, res) {
  if (!verifyAgent(req)) { reply(res, 401, { error: "Conector no autorizado." }); return false; }
  return true;
}

function storeError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function storeConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw storeError("El almacén del panel no está configurado: faltan las variables de Upstash Redis.", "STORE_NOT_CONFIGURED");
  let parsed;
  try { parsed = new URL(url); } catch { throw storeError("El almacén del panel no está configurado: la URL de Upstash Redis no es válida.", "STORE_NOT_CONFIGURED"); }
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw storeError("El almacén del panel no está configurado: la URL de Upstash Redis debe ser https.", "STORE_NOT_CONFIGURED");
  }
  return { url: url.replace(/\/+$/, ""), token };
}

async function redisCommand(command) {
  const { url, token } = storeConfig();
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(10000)
    });
  } catch {
    throw storeError("No se pudo contactar el almacén del panel.", "STORE_UNAVAILABLE");
  }
  let payload = null;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok || !payload || typeof payload !== "object" || "error" in payload || !("result" in payload)) {
    throw storeError("El almacén del panel respondió con error (" + response.status + ").", "STORE_UNAVAILABLE");
  }
  return payload.result;
}

function normalizeEtag(value) {
  let text = String(value || "").trim();
  if (/^W\//i.test(text)) text = text.slice(2).trim();
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) text = text.slice(1, -1).trim();
  return text;
}

function etagMatches(ifNoneMatch, rev) {
  if (!ifNoneMatch) return false;
  const wanted = "dcx-" + rev;
  return String(ifNoneMatch).split(",").some((item) => {
    const normalized = normalizeEtag(item);
    return normalized === "*" || normalized === wanted;
  });
}

function revFromEtag(etag) {
  const match = /^dcx-(\d+)$/.exec(normalizeEtag(etag));
  if (!match) return null;
  const rev = Number(match[1]);
  return Number.isSafeInteger(rev) ? rev : null;
}

export async function readState(ifNoneMatch) {
  const result = await redisCommand(["GET", STATE_KEY]);
  if (result === null || result === undefined) return { state: EMPTY_STATE(), etag: null, missing: true };
  if (typeof result !== "string") throw new Error("El estado de tareas no tiene un formato válido.");
  let envelope;
  try { envelope = JSON.parse(result); } catch { throw new Error("El estado de tareas no tiene un formato válido."); }
  const state = envelope && typeof envelope === "object" ? envelope.state : null;
  if (!envelope || !Number.isInteger(envelope.rev) || envelope.rev < 1 ||
      !state || state.version !== 1 || !Array.isArray(state.tasks)) {
    throw new Error("El estado de tareas no tiene un formato válido.");
  }
  state.tasks = state.tasks.filter((task) => task && typeof task.id === "string").slice(0, 200);
  if (!state.agent || typeof state.agent !== "object" || Array.isArray(state.agent)) {
    state.agent = { lastSeen: null, version: null, hostname: null };
  }
  const etag = '"dcx-' + envelope.rev + '"';
  if (etagMatches(ifNoneMatch, envelope.rev)) return { state: null, etag, notModified: true };
  return { state, etag, missing: false };
}

export async function saveState(state, etag) {
  state.updatedAt = Date.now();
  let expected;
  if (etag === null || etag === undefined) {
    expected = -1;
  } else {
    expected = revFromEtag(etag);
    if (expected === null) throw storeError("precondition failed: la revisión indicada no es válida.", "STORE_PRECONDITION_FAILED");
  }
  const newRev = expected === -1 ? 1 : expected + 1;
  const envelope = JSON.stringify({ rev: newRev, state });
  await redisCommand(["SET", STATE_KEY, envelope]);
  return '"dcx-' + newRev + '"';
}

export async function mutateState(mutator) {
  let lastError;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const snapshot = await readState();
    const state = snapshot.state || EMPTY_STATE();
    const value = await mutator(state);
    try {
      const etag = await saveState(state, snapshot.etag);
      return { state, etag, value };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("No se pudo guardar el estado de tareas.");
}
