(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");

  function closeMenu() {
    nav?.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Abrir menú");
  }

  menuButton?.addEventListener("click", () => {
    if (!nav) return;
    const isOpen = nav.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  });

  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  const desktopNav = window.matchMedia("(min-width: 761px)");
  const syncNavBreakpoint = () => { if (desktopNav.matches) closeMenu(); };
  if (typeof desktopNav.addEventListener === "function") {
    desktopNav.addEventListener("change", syncNavBreakpoint);
  } else {
    desktopNav.addListener(syncNavBreakpoint);
  }
  window.addEventListener("resize", syncNavBreakpoint, { passive: true });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  document.addEventListener("click", (event) => {
    if (!nav || !menuButton || !nav.classList.contains("is-open")) return;
    if (!nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });

  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  const projectCards = [...document.querySelectorAll(".project-card[data-category]")];

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const selected = button.dataset.filter;
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      projectCards.forEach((card) => {
        card.hidden = selected !== "todos" && card.dataset.category !== selected;
      });
    });
  });

  // A small local clock makes the visual status feel alive without implying server telemetry.
  const liveClock = document.getElementById("live-clock");
  let clockTimer = 0;

  function updateClock() {
    if (!liveClock) return;
    liveClock.textContent = new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(new Date());
  }

  function startClock() {
    if (!liveClock || clockTimer || document.hidden) return;
    updateClock();
    clockTimer = window.setInterval(updateClock, 1000);
  }

  function stopClock() {
    if (!clockTimer) return;
    window.clearInterval(clockTimer);
    clockTimer = 0;
  }

  startClock();

  const progressFill = document.getElementById("scroll-progress-fill");
  const timelineTrack = document.querySelector(".timeline");
  let scrollFrame = 0;

  function updateScrollProgress() {
    scrollFrame = 0;
    if (!progressFill || document.hidden) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressFill.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    if (timelineTrack) {
      const rect = timelineTrack.getBoundingClientRect();
      const marker = window.innerHeight * 0.62;
      const timelineProgress = Math.min(1, Math.max(0, (marker - rect.top) / Math.max(rect.height, 1)));
      timelineTrack.style.setProperty("--timeline-progress", timelineProgress.toFixed(4));
    }
  }

  function requestScrollProgress() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScrollProgress);
  }

  window.addEventListener("scroll", requestScrollProgress, { passive: true });
  window.addEventListener("resize", requestScrollProgress, { passive: true });
  requestScrollProgress();

  // Reveal content when it enters the viewport; each group gets a short, non-blocking stagger.
  const revealTargets = document.querySelectorAll(
    ".intro-grid .section-heading, .intro-copy, .principle, .projects-heading .section-heading, " +
    ".project-card, .timeline-intro, .timeline li, .founder-mark, .founder-copy, .closing-inner"
  );

  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

    revealTargets.forEach((element, index) => {
      element.classList.add("motion-reveal");
      element.style.transitionDelay = (Math.min(index % 4, 3) * 48) + "ms";
      revealObserver.observe(element);
    });
  }

  // Continuous decorative motion runs only near the viewport and pauses with hidden tabs.
  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    const animatedSurfaces = document.querySelectorAll(".hero-visual, .project-card");
    const motionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("motion-paused", !entry.isIntersecting);
      });
    }, { rootMargin: "100px 0px", threshold: 0.01 });
    animatedSurfaces.forEach((element) => motionObserver.observe(element));
  }

  // The timeline lights up its current milestone as the reader moves through it.
  const timelineItems = [...document.querySelectorAll(".timeline li")];

  if (!reduceMotion.matches && "IntersectionObserver" in window && timelineItems.length) {
    const timelineObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        timelineItems.forEach((item) => item.classList.toggle("is-current", item === entry.target));
      });
    }, { threshold: 0.15, rootMargin: "-42% 0px -42% 0px" });

    timelineItems.forEach((item) => timelineObserver.observe(item));
  }

  // Lightweight pointer tilt: direct transform updates only, never layout properties.
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!reduceMotion.matches && finePointer) {
    function addTilt(element, strength, perspective) {
      element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        const rotateX = (-y * strength).toFixed(2);
        const rotateY = (x * strength).toFixed(2);
        element.style.transform =
          "perspective(" + perspective + "px) rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) translateY(-3px)";
      });

      element.addEventListener("pointerleave", () => {
        element.style.transform = "";
      });
    }

    projectCards.forEach((card) => addTilt(card, 3.2, 1100));
    const heroVisual = document.querySelector(".hero-visual");
    if (heroVisual) addTilt(heroVisual, 1.35, 1400);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      root.classList.add("motion-page-hidden");
      stopClock();
      if (scrollFrame) {
        window.cancelAnimationFrame(scrollFrame);
        scrollFrame = 0;
      }
      return;
    }
    root.classList.remove("motion-page-hidden");
    startClock();
    requestScrollProgress();
  });

  const year = document.getElementById("current-year");
  if (year) year.textContent = String(new Date().getFullYear());
})();