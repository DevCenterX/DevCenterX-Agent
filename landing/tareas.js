(() => {
  const $ = (selector) => document.querySelector(selector);
  const loginView = $("#login-view");
  const boardView = $("#board-view");
  const loginForm = $("#login-form");
  const loginMessage = $("#login-message");
  const taskForm = $("#task-form");
  const taskMessage = $("#task-message");
  const taskList = $("#task-list");
  const filters = [...document.querySelectorAll("[data-task-filter]")];
  const state = { tasks: [], filter: "all", etag: null, timer: 0, loading: false, failures: 0 };

  const labels = {
    pending: "Pendiente",
    running: "En ejecución",
    completed: "Completada",
    failed: "Con error",
    canceled: "Cancelada"
  };
  const priorityLabels = { low: "Prioridad baja", normal: "Prioridad normal", high: "Prioridad alta" };

  async function request(path, options = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    let response;
    try {
      response = await fetch(path, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(options.body ? { "Content-Type": "application/json" } : {})
      }
      });
    } catch {
      throw new Error("Sin conexión con el panel. Revisa tu red e inténtalo de nuevo.");
    } finally {
      window.clearTimeout(timeout);
    }
    let data = null;
    if (response.status !== 204 && response.status !== 304) {
      const text = await response.text();
      try { data = text ? JSON.parse(text) : null; } catch { data = { error: response.ok ? (text || "Respuesta no válida.") : "No se pudo conectar con el panel privado. Inténtalo de nuevo." }; }
    }
    if (!response.ok && response.status !== 304) {
      const error = new Error(data?.error || "No se pudo completar la solicitud.");
      error.status = response.status;
      throw error;
    }
    return { response, data };
  }

  function showLogin(message = "") {
    boardView.hidden = true;
    loginView.hidden = false;
    loginMessage.textContent = message;
    if (state.timer) window.clearInterval(state.timer);
    state.timer = 0;
    window.setTimeout(() => $("#login-password")?.focus(), 40);
  }

  function showBoard() {
    loginView.hidden = true;
    boardView.hidden = false;
    if (!state.timer) {
      refreshTasks();
      state.timer = window.setInterval(() => { if (!document.hidden) refreshTasks(); }, 8000);
    }
  }

  async function checkSession() {
    try {
      const result = await request("/api/auth");
      if (result.data?.authenticated) showBoard();
      else showLogin();
    } catch (error) {
      showLogin(error.message || "No se pudo comprobar la sesión.");
    }
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector("button[type=submit]");
    const password = $("#login-password").value;
    button.disabled = true;
    loginMessage.textContent = "Verificando acceso…";
    try {
      await request("/api/auth", { method: "POST", body: JSON.stringify({ password }) });
      $("#login-password").value = "";
      loginMessage.textContent = "";
      state.etag = null;
      showBoard();
    } catch (error) {
      loginMessage.textContent = error.message;
      $("#login-password").select();
    } finally {
      button.disabled = false;
    }
  });

  $("#logout-button").addEventListener("click", async () => {
    try { await request("/api/auth", { method: "DELETE" }); } catch (_) {}
    state.etag = null;
    showLogin("Sesión cerrada.");
  });

  taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("#submit-task");
    button.disabled = true;
    taskMessage.textContent = "Enviando a la cola…";
    const payload = {
      title: $("#task-title").value,
      description: $("#task-description").value,
      priority: $("#task-priority").value
    };
    try {
      await request("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
      taskForm.reset();
      $("#task-priority").value = "normal";
      taskMessage.style.color = "var(--green)";
      taskMessage.textContent = "Tarea guardada. El agente la recogerá cuando esté conectado.";
      await refreshTasks();
    } catch (error) {
      taskMessage.style.color = "var(--danger)";
      taskMessage.textContent = error.message;
      if (error.status === 401) showLogin("Tu sesión ha caducado. Vuelve a entrar.");
    } finally {
      button.disabled = false;
    }
  });

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.taskFilter;
      filters.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      renderTasks();
    });
  });

  $("#refresh-button").addEventListener("click", () => refreshTasks(true));

  async function cancelTask(taskId, button) {
    button.disabled = true;
    try {
      await request("/api/tasks", { method: "PATCH", body: JSON.stringify({ action: "cancel", taskId }) });
      await refreshTasks(true);
    } catch (error) {
      taskMessage.style.color = "var(--danger)";
      taskMessage.textContent = error.message;
      button.disabled = false;
    }
  }

  function formatTime(timestamp) {
    if (!timestamp) return "—";
    return new Intl.DateTimeFormat("es-MX", { dateStyle: "short", timeStyle: "short" }).format(new Date(timestamp));
  }

  function relativeTime(timestamp) {
    if (!timestamp) return "sin conexión registrada";
    const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (seconds < 60) return "hace unos segundos";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return "visto hace " + minutes + " min";
    const hours = Math.floor(minutes / 60);
    return "visto hace " + hours + " h";
  }

  function renderAgent(agent = {}) {
    const presence = $("#agent-presence");
    const title = $("#agent-status");
    const detail = $("#agent-detail");
    presence.classList.toggle("is-online", Boolean(agent.online));
    title.textContent = agent.online ? "Agente conectado" : "Agente desconectado";
    const host = agent.hostname ? " · " + agent.hostname : "";
    const version = agent.version ? " · " + agent.version : "";
    detail.textContent = relativeTime(agent.lastSeen) + host + version;
  }

  function renderMetrics() {
    const counts = { pending: 0, running: 0, completed: 0, failed: 0 };
    state.tasks.forEach((task) => { if (Object.prototype.hasOwnProperty.call(counts, task.status)) counts[task.status] += 1; });
    $("#count-pending").textContent = String(counts.pending);
    $("#count-running").textContent = String(counts.running);
    $("#count-completed").textContent = String(counts.completed);
    $("#count-failed").textContent = String(counts.failed);
  }

  function makeTaskCard(task) {
    const card = document.createElement("article");
    card.className = "task-card";

    const top = document.createElement("div");
    top.className = "task-card-top";
    const title = document.createElement("h3");
    title.textContent = task.title;
    top.append(title);

    const status = document.createElement("span");
    status.className = "task-status " + task.status;
    status.textContent = labels[task.status] || task.status;
    top.append(status);
    card.append(top);

    const description = document.createElement("p");
    description.className = "task-card-description";
    description.textContent = task.description;
    card.append(description);

    const meta = document.createElement("div");
    meta.className = "task-meta";
    const priority = document.createElement("span");
    priority.className = "task-priority " + task.priority;
    priority.textContent = priorityLabels[task.priority] || "Prioridad normal";
    const created = document.createElement("span");
    created.textContent = "Creada " + formatTime(task.createdAt);
    meta.append(priority, created);

    if (task.startedAt) {
      const started = document.createElement("span");
      started.textContent = "Inició " + formatTime(task.startedAt);
      meta.append(started);
    }
    if (task.completedAt) {
      const completed = document.createElement("span");
      completed.textContent = "Terminó " + formatTime(task.completedAt);
      meta.append(completed);
    }
    if (task.status === "pending" || task.status === "running") {
      const actions = document.createElement("span");
      actions.className = "task-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "task-cancel";
      cancel.textContent = task.status === "running" ? "Solicitar cancelación" : "Cancelar";
      cancel.addEventListener("click", () => cancelTask(task.id, cancel));
      actions.append(cancel);
      meta.append(actions);
    }
    card.append(meta);

    if (task.result || task.error) {
      const result = document.createElement("div");
      result.className = "task-result" + (task.status === "failed" ? " is-error" : "");
      const heading = document.createElement("strong");
      heading.textContent = task.status === "failed" ? "Error del agente" : "Resultado";
      const content = document.createElement("pre");
      content.textContent = task.error || task.result;
      result.append(heading, content);
      card.append(result);
    }
    return card;
  }

  function renderTasks() {
    renderMetrics();
    const visible = state.tasks.filter((task) => state.filter === "all" || task.status === state.filter);
    taskList.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "task-empty";
      const line = document.createElement("span");
      line.className = "empty-line";
      const title = document.createElement("strong");
      title.textContent = state.filter === "all" ? "Todavía no hay tareas" : "No hay tareas en esta categoría";
      const text = document.createElement("p");
      text.textContent = state.filter === "all" ? "Crea la primera instrucción para el agente." : "Prueba otro filtro o crea una tarea nueva.";
      empty.append(line, title, text);
      taskList.append(empty);
      return;
    }
    visible.forEach((task) => taskList.append(makeTaskCard(task)));
  }

  async function refreshTasks(force = false) {
    if (state.loading || boardView.hidden) return;
    state.loading = true;
    const sync = $("#sync-label");
    if (force) sync.textContent = "Actualizando…";
    try {
      const headers = {};
      if (state.etag && !force) headers["If-None-Match"] = state.etag;
      const { response, data } = await request("/api/tasks", { headers });
      if (response.status === 304) {
        sync.textContent = "Al día · " + new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" }).format(new Date());
        return;
      }
      state.etag = response.headers.get("ETag") || null;
      state.failures = 0;
      state.tasks = Array.isArray(data?.tasks) ? data.tasks : [];
      renderAgent(data?.agent || {});
      renderTasks();
      sync.textContent = "Sincronizado · " + new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    } catch (error) {
      state.failures += 1;
      sync.textContent = "Sin conexión con el panel · reintento automático";
      if (error.status === 401) showLogin("Tu sesión ha caducado. Vuelve a entrar.");
    } finally {
      state.loading = false;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !boardView.hidden) refreshTasks();
  });
  window.addEventListener("online", () => { if (!boardView.hidden) refreshTasks(true); });

  checkSession();
})();