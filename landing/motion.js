(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const supportsObserver = "IntersectionObserver" in window;

  function markAllVisible() {
    root.classList.remove("motion-ready");
    document.querySelectorAll("[data-reveal], [data-draw]").forEach((el) => el.classList.add("is-visible"));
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

  const targets = [...document.querySelectorAll("[data-reveal], [data-draw]")];

  // Retraso escalonado dentro de cada grupo visible.
  const groups = new Map();
  targets.forEach((el) => {
    const group = el.closest("[data-reveal-group]");
    if (!group) return;
    const list = groups.get(group) || [];
    list.push(el);
    groups.set(group, list);
  });
  groups.forEach((list) => {
    list.forEach((el, index) => {
      el.style.setProperty("--reveal-delay", Math.min(index, 6) * 65 + "ms");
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
      const duration = 460;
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

  const onPreferenceChange = (event) => {
    if (!event.matches) return;
    revealObserver.disconnect();
    countObserver.disconnect();
    markAllVisible();
  };
  if (typeof reduce.addEventListener === "function") reduce.addEventListener("change", onPreferenceChange);
})();
