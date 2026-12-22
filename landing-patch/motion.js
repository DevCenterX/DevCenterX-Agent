(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const supportsObserver = "IntersectionObserver" in window;

  function markAllVisible() {
    root.classList.remove("motion-ready");
    document.querySelectorAll("[data-reveal], [data-draw], [data-split]").forEach((el) => el.classList.add("is-visible"));
    document.querySelectorAll("[data-count]").forEach((el) => {
      el.textContent = el.dataset.count;
    });
    const login = document.querySelector(".tasks-login");
    if (login) login.classList.add("is-visible");
  }

  if (reduce.matches || !supportsObserver) {
    markAllVisible();
    return;
  }

  root.classList.add("motion-ready");

  // Titulares con máscara: cada palabra entra en su propio recorte.
  // El texto queda como una sola etiqueta accesible en el encabezado.
  const splitTargets = [...document.querySelectorAll("[data-split]")];
  splitTargets.forEach((heading) => {
    const text = (heading.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) return;
    const words = text.split(" ");
    if (words.length < 2) return;
    heading.setAttribute("aria-label", text);
    heading.textContent = "";
    const fragment = document.createDocumentFragment();
    words.forEach((word, index) => {
      const outer = document.createElement("span");
      outer.className = "mw";
      outer.setAttribute("aria-hidden", "true");
      outer.style.setProperty("--w", String(Math.min(index, 6)));
      const inner = document.createElement("span");
      inner.className = "mwi";
      inner.textContent = word;
      outer.appendChild(inner);
      fragment.appendChild(outer);
      if (index < words.length - 1) fragment.appendChild(document.createTextNode(" "));
    });
    heading.appendChild(fragment);
  });

  const targets = [...document.querySelectorAll("[data-reveal], [data-draw], [data-split]")];

  // Retraso escalonado dentro de cada grupo visible.
  const groups = new Map();
  targets.forEach((el) => {
    const group = el.closest("[data-reveal-group]");
    if (!group || el.hasAttribute("data-split")) return;
    const list = groups.get(group) || [];
    list.push(el);
    groups.set(group, list);
  });
  groups.forEach((list) => {
    list.forEach((el, index) => {
      el.style.setProperty("--reveal-delay", Math.min(index, 6) * 60 + "ms");
    });
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

  targets.forEach((el) => revealObserver.observe(el));

  // Cifras: cuentan una sola vez al entrar en pantalla.
  const counters = [...document.querySelectorAll("[data-count]")];
  const countObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      countObserver.unobserve(el);
      const end = Number(el.dataset.count);
      if (!Number.isFinite(end)) return;
      const start = performance.now();
      const duration = 480;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(end * eased));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });

  counters.forEach((el) => countObserver.observe(el));

  // Acceso de Tareas: entrada suave de una sola vez.
  const login = document.querySelector(".tasks-login");
  if (login) {
    [...login.children].forEach((el, index) => {
      el.style.setProperty("--reveal-delay", Math.min(index, 6) * 60 + "ms");
    });
    const loginObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        login.classList.add("is-visible");
        loginObserver.unobserve(login);
      });
    }, { threshold: 0.15 });
    loginObserver.observe(login);
  }

  // Halo que sigue al cursor: solo con puntero fino, un rAF por movimiento.
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const glowTargets = [...document.querySelectorAll("[data-glow]")];
  if (finePointer.matches && glowTargets.length) {
    glowTargets.forEach((el) => {
      let frame = 0;
      let x = 0;
      let y = 0;
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        x = event.clientX - rect.left;
        y = event.clientY - rect.top;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          el.style.setProperty("--gx", x.toFixed(0) + "px");
          el.style.setProperty("--gy", y.toFixed(0) + "px");
        });
      }, { passive: true });
    });
  }

  const onPreferenceChange = (event) => {
    if (!event.matches) return;
    revealObserver.disconnect();
    countObserver.disconnect();
    markAllVisible();
  };
  if (typeof reduce.addEventListener === "function") reduce.addEventListener("change", onPreferenceChange);
})();
