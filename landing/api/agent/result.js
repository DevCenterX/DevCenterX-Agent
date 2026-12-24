import { mutateState, parseBody, reply, requireAgent } from "../_tasks-shared.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return reply(res, 405, { error: "Método no permitido." }); }
  if (!requireAgent(req, res)) return;
  const body = parseBody(req);
  if (typeof body?.taskId !== "string" || !["completed", "failed"].includes(body?.status)) {
    return reply(res, 400, { error: "Resultado no válido." });
  }
  const result = typeof body.result === "string" ? body.result.slice(0, 1200) : "";
  const errorText = typeof body.error === "string" ? body.error.slice(0, 2000) : "";
  try {
    const saved = await mutateState((state) => {
      const task = state.tasks.find((item) => item.id === body.taskId);
      if (!task) return "not-found";
      if (task.status === "canceled" || task.cancelRequested) {
        task.status = "canceled";
        task.result = result;
        task.completedAt = Date.now();
        task.updatedAt = Date.now();
        return "canceled";
      }
      task.status = body.status;
      task.result = result;
      task.error = errorText;
      task.completedAt = Date.now();
      task.updatedAt = Date.now();
      return "ok";
    });
    if (saved.value === "not-found") return reply(res, 404, { error: "Tarea no encontrada." });
    return reply(res, 200, { ok: true, status: saved.value === "canceled" ? "canceled" : body.status });
  } catch (error) {
    console.error("[result]", error?.code || "", String(error?.message || error).slice(0, 500));
    return reply(res, 503, { error: "No se pudo guardar el resultado." });
  }
}
