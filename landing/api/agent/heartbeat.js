import { mutateState, parseBody, reply, requireAgent } from "../_tasks-shared.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return reply(res, 405, { error: "Método no permitido." }); }
  if (!requireAgent(req, res)) return;
  const body = parseBody(req) || {};
  try {
    await mutateState((state) => {
      state.agent = {
        lastSeen: Date.now(),
        version: typeof body.version === "string" ? body.version.slice(0, 40) : "OpenClaw",
        hostname: typeof body.hostname === "string" ? body.hostname.slice(0, 80) : "Linux"
      };
    });
    return reply(res, 200, { ok: true });
  } catch (error) {
    console.error("[heartbeat]", error?.code || "", String(error?.message || error).slice(0, 500));
    return reply(res, 503, { error: "No se pudo actualizar el estado del agente." });
  }
}
