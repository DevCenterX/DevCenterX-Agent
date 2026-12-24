import { randomUUID } from "node:crypto";
import { mutateState, parseBody, readState, reply, requireAdmin, sameOrigin } from "./_tasks-shared.js";

function validText(value, max) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
}

export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  if (req.method === "GET") {
    try {
      const snapshot = await readState(req.headers["if-none-match"]);
      if (snapshot.notModified) return reply(res, 304, null, { ETag: snapshot.etag });
      if (snapshot.missing) {
        const seeded = await mutateState(() => null);
        snapshot.state = seeded.state;
        snapshot.etag = seeded.etag;
      }
      const tasks = snapshot.state.tasks.slice().sort((a, b) => b.createdAt - a.createdAt);
      const lastSeen = snapshot.state.agent.lastSeen || null;
      const online = Boolean(lastSeen && Date.now() - lastSeen < 55 * 60 * 1000);
      return reply(res, 200, {
        tasks,
        agent: {
          online,
          lastSeen,
          version: snapshot.state.agent.version || null,
          hostname: snapshot.state.agent.hostname || null
        }
      }, snapshot.etag ? { ETag: snapshot.etag } : {});
    } catch (error) {
      console.error("[tasks]", error?.code || "", String(error?.message || error).slice(0, 500));
      return reply(res, 503, { error: "No se pudo consultar el panel de tareas." });
    }
  }
  if (!sameOrigin(req)) return reply(res, 403, { error: "Origen no permitido." });
  const body = parseBody(req);
  if (req.method === "POST") {
    if (!validText(body?.title, 120) || !validText(body?.description, 4000)) {
      return reply(res, 400, { error: "Escribe un título y describe la tarea (máximo 4,000 caracteres)." });
    }
    const priority = ["low", "normal", "high"].includes(body.priority) ? body.priority : "normal";
    const task = {
      id: randomUUID(),
      title: body.title.trim(),
      description: body.description.trim(),
      priority,
      status: "pending",
      result: "",
      error: "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      startedAt: null,
      completedAt: null,
      cancelRequested: false
    };
    try {
      const saved = await mutateState((state) => {
        state.tasks.unshift(task);
        state.tasks = state.tasks.slice(0, 200);
        return task.id;
      });
      return reply(res, 201, { task: saved.state.tasks.find((item) => item.id === task.id) });
    } catch (error) {
      console.error("[tasks]", error?.code || "", String(error?.message || error).slice(0, 500));
      return reply(res, 503, { error: "No se pudo guardar la tarea." });
    }
  }
  if (req.method === "PATCH") {
    if (body?.action !== "cancel" || typeof body.taskId !== "string") {
      return reply(res, 400, { error: "Acción no válida." });
    }
    try {
      const saved = await mutateState((state) => {
        const task = state.tasks.find((item) => item.id === body.taskId);
        if (!task) return "not-found";
        if (task.status === "pending") {
          task.status = "canceled";
          task.completedAt = Date.now();
        } else if (task.status === "running") {
          task.cancelRequested = true;
        } else {
          return "not-active";
        }
        task.updatedAt = Date.now();
        return "ok";
      });
      if (saved.value === "not-found") return reply(res, 404, { error: "Tarea no encontrada." });
      if (saved.value === "not-active") return reply(res, 409, { error: "La tarea ya terminó." });
      return reply(res, 200, { ok: true });
    } catch (error) {
      console.error("[tasks]", error?.code || "", String(error?.message || error).slice(0, 500));
      return reply(res, 503, { error: "No se pudo actualizar la tarea." });
    }
  }
  res.setHeader("Allow", "GET, POST, PATCH");
  return reply(res, 405, { error: "Método no permitido." });
}
