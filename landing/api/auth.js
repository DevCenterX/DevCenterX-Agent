import { clearSessionCookie, issueSessionCookie, parseBody, reply, sameOrigin, verifyAdmin } from "./_tasks-shared.js";
import { timingSafeEqual } from "node:crypto";

const attempts = new Map();

function equalSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export default async function handler(req, res) {
  if (req.method === "GET") return reply(res, 200, { authenticated: verifyAdmin(req) });
  if (req.method !== "POST" && req.method !== "DELETE") {
    res.setHeader("Allow", "GET, POST, DELETE");
    return reply(res, 405, { error: "Método no permitido." });
  }
  if (!sameOrigin(req)) return reply(res, 403, { error: "Origen no permitido." });
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", clearSessionCookie());
    return reply(res, 200, { ok: true });
  }
  const ip = String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim(), now = Date.now();
  if (attempts.size > 5000) {
    for (const [key, value] of attempts) if (value.resetAt < now) attempts.delete(key);
  }
  const current = attempts.get(ip) || { count: 0, resetAt: now + 600000 };
  if (current.resetAt < now) { current.count = 0; current.resetAt = now + 600000; }
  current.count += 1;
  attempts.set(ip, current);
  if (current.count > 12) return reply(res, 429, { error: "Demasiados intentos. Prueba más tarde." });
  const body = parseBody(req), configured = process.env.TASKS_ADMIN_PASSWORD;
  if (!configured) return reply(res, 503, { error: "El acceso al panel aún no está configurado." });
  if (!equalSecret(body?.password, configured)) return reply(res, 401, { error: "La contraseña no es correcta." });
  attempts.delete(ip);
  try { res.setHeader("Set-Cookie", issueSessionCookie()); } catch { return reply(res, 503, { error: "El acceso al panel aún no está configurado." }); }
  return reply(res, 200, { ok: true });
}
