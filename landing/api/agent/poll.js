import { mutateState, readState, reply, requireAgent } from "../_tasks-shared.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return reply(res, 405, { error: "Método no permitido." }); }
  if (!requireAgent(req, res)) return;
  try {
    const snapshot = await readState(req.headers["if-none-match"]);
    if (snapshot.notModified) return reply(res, 304, null, { ETag: snapshot.etag });
    if (snapshot.missing) {
      const seeded = await mutateState(() => null);
      snapshot.state = seeded.state;
      snapshot.etag = seeded.etag;
    }
    const next = snapshot.state.tasks.filter((task) => task.status === "pending").sort((a, b) => a.createdAt - b.createdAt)[0];
    if (!next) return reply(res, 204, null, snapshot.etag ? { ETag: snapshot.etag } : {});
    const claimed = await mutateState((state) => {
      const task = state.tasks.find((item) => item.id === next.id);
      if (!task || task.status !== "pending") return null;
      task.status = "running";
      task.startedAt = Date.now();
      task.updatedAt = Date.now();
      return task;
    });
    if (!claimed.value) return reply(res, 204, null, claimed.etag ? { ETag: claimed.etag } : {});
    return reply(res, 200, { task: claimed.value }, claimed.etag ? { ETag: claimed.etag } : {});
  } catch (error) {
    console.error("[poll]", error?.code || "", String(error?.message || error).slice(0, 500));
    return reply(res, 503, { error: "No se pudo consultar la cola." });
  }
}
