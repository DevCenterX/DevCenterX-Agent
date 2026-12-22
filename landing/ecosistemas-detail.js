(() => {
  const dialog = document.getElementById("eco-detail");
  if (!dialog) return;

  const openers = document.querySelectorAll("[data-eco-open]");
  const closers = dialog.querySelectorAll("[data-eco-close]");
  const scenes = [...dialog.querySelectorAll("[data-scene]")];
  if (!scenes.length) return;

  const player = dialog.querySelector("[data-player]");
  const fill = dialog.querySelector("[data-player-fill]");
  const track = dialog.querySelector("[data-player-track]");
  const time = dialog.querySelector("[data-player-time]");
  const counter = dialog.querySelector("[data-player-count]");
  const sceneLabel = dialog.querySelector("[data-player-scene]");
  const toggle = dialog.querySelector("[data-player-toggle]");
  const replay = dialog.querySelector("[data-player-replay]");
  const prev = dialog.querySelector("[data-player-prev]");
  const next = dialog.querySelector("[data-player-next]");
  const full = dialog.querySelector("[data-player-fullscreen]");
  const jumps = [...dialog.querySelectorAll("[data-scene-goto]")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const durations = scenes.map((scene) => Number(scene.dataset.duration) || 4500);
  const starts = durations.reduce((acc, d, i) => {
    acc.push(i ? acc[i - 1] + durations[i - 1] : 0);
    return acc;
  }, []);
  const total = durations.reduce((a, b) => a + b, 0);

  let elapsed = 0;
  let playing = false;
  let raf = 0;
  let last = 0;
  let current = -1;

  const pad = (n) => String(n).padStart(2, "0");
  const clock = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ":" + pad(s % 60);
  };
  const indexAt = (ms) => {
    let i = 0;
    while (i < scenes.length - 1 && ms >= starts[i + 1]) i++;
    return i;
  };

  function render() {
    const progress = total ? Math.min(1, elapsed / total) : 0;
    if (fill) fill.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    if (track) track.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    if (time) time.textContent = clock(elapsed) + " / " + clock(total);
    const index = indexAt(elapsed);
    if (index !== current) {
      current = index;
      scenes.forEach((scene, i) => scene.classList.toggle("is-active", i === index));
      jumps.forEach((button, i) => {
        const on = i === index;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-current", on ? "true" : "false");
      });
      if (counter) counter.textContent = (index + 1) + " / " + scenes.length;
      if (sceneLabel) sceneLabel.textContent = scenes[index].dataset.sceneName || "";
    }
  }

  function setToggleState(state) {
    if (!toggle) return;
    toggle.dataset.state = state;
    const label = state === "playing"
      ? "Pausar"
      : elapsed >= total ? "Reproducir de nuevo" : "Reproducir";
    toggle.setAttribute("aria-label", label);
  }

  function tick(now) {
    if (!playing) return;
    elapsed += now - last;
    last = now;
    if (elapsed >= total) {
      elapsed = total;
      render();
      stop();
      return;
    }
    render();
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    setToggleState("paused");
  }

  function play() {
    if (elapsed >= total) elapsed = 0;
    playing = true;
    last = performance.now();
    setToggleState("playing");
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function seekTo(ms) {
    elapsed = Math.max(0, Math.min(total, ms));
    if (elapsed >= total) {
      render();
      stop();
      return;
    }
    render();
    if (playing) {
      last = performance.now();
      setToggleState("playing");
    } else {
      setToggleState("paused");
    }
  }

  function goToScene(index) {
    const i = Math.max(0, Math.min(scenes.length - 1, index));
    elapsed = starts[i] + (starts[i] < total - 1 ? 1 : 0);
    render();
    if (playing) {
      last = performance.now();
      setToggleState("playing");
    } else {
      setToggleState("paused");
    }
  }

  function step(direction) {
    const i = indexAt(elapsed);
    if (direction < 0) goToScene(elapsed - starts[i] > 1500 ? i : i - 1);
    else goToScene(Math.min(scenes.length - 1, i + 1));
  }

  // En móvil, si el reproductor quedó fuera de pantalla, tráelo al cambiar de escena.
  function revealPlayer() {
    const body = dialog.querySelector(".eco-detail-body");
    const main = dialog.querySelector(".eco-detail-main");
    if (!body || !main) return;
    const bodyTop = body.getBoundingClientRect().top;
    const mainTop = main.getBoundingClientRect().top;
    if (mainTop < bodyTop - 2) {
      body.scrollTo({
        top: Math.max(0, body.scrollTop + (mainTop - bodyTop) - 12),
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    }
  }

  toggle?.addEventListener("click", () => {
    if (playing) stop();
    else play();
  });

  replay?.addEventListener("click", () => {
    elapsed = 0;
    stop();
    render();
    play();
  });

  prev?.addEventListener("click", () => { step(-1); revealPlayer(); });
  next?.addEventListener("click", () => { step(1); revealPlayer(); });

  jumps.forEach((button) => {
    button.addEventListener("click", () => {
      goToScene(Number(button.dataset.sceneGoto) || 0);
      revealPlayer();
    });
  });

  /* Barra de avance: clic, arrastre y teclado */
  if (track) {
    const seekFromPointer = (event) => {
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      seekTo(ratio * total);
    };
    track.addEventListener("pointerdown", (event) => {
      if (event.button && event.button !== 0) return;
      event.preventDefault();
      track.focus({ preventScroll: true });
      if (track.setPointerCapture) track.setPointerCapture(event.pointerId);
      seekFromPointer(event);
    });
    track.addEventListener("pointermove", (event) => {
      if (track.hasPointerCapture && track.hasPointerCapture(event.pointerId)) seekFromPointer(event);
    });
    const release = (event) => {
      if (track.releasePointerCapture && track.hasPointerCapture(event.pointerId)) {
        track.releasePointerCapture(event.pointerId);
      }
    };
    track.addEventListener("pointerup", release);
    track.addEventListener("pointercancel", release);
    track.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); event.stopPropagation(); seekTo(elapsed - 1000); }
      else if (event.key === "ArrowRight") { event.preventDefault(); event.stopPropagation(); seekTo(elapsed + 1000); }
      else if (event.key === "Home") { event.preventDefault(); event.stopPropagation(); seekTo(0); }
      else if (event.key === "End") { event.preventDefault(); event.stopPropagation(); seekTo(total); }
      else if (event.key === " " || event.key === "Enter") {
        event.preventDefault(); event.stopPropagation();
        if (playing) stop(); else play();
      }
    });
  }

  /* Pantalla completa del reproductor */
  if (full && player) {
    full.addEventListener("click", () => {
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      } else if (player.requestFullscreen) {
        player.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === player;
      full.dataset.state = on ? "on" : "off";
      full.setAttribute("aria-label", on ? "Salir de pantalla completa" : "Pantalla completa");
    });
  }

  function lockScroll(locked) {
    document.documentElement.style.overflow = locked ? "hidden" : "";
  }

  function reset() {
    elapsed = 0;
    current = -1;
    stop();
    render();
    const side = dialog.querySelector(".eco-detail-side");
    if (side) side.scrollTop = 0;
    const body = dialog.querySelector(".eco-detail-body");
    if (body) body.scrollTop = 0;
  }

  openers.forEach((button) => {
    button.addEventListener("click", () => {
      if (dialog.open) return;
      reset();
      lockScroll(true);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      const shell = dialog.querySelector(".eco-detail-shell");
      if (shell) { shell.tabIndex = -1; shell.focus({ preventScroll: true }); }
      if (reduceMotion.matches) {
        setToggleState("paused");
      } else {
        play();
      }
    });
  });

  closers.forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("keydown", (event) => {
    const tag = event.target && event.target.tagName;
    const interactive = tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";
    if (event.key === " " && !interactive && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      if (playing) stop(); else play();
    } else if (event.key === "ArrowLeft" && tag !== "INPUT" && event.target !== track) {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight" && tag !== "INPUT" && event.target !== track) {
      event.preventDefault();
      step(1);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) stop();
  });

  dialog.addEventListener("close", () => {
    if (document.fullscreenElement === player) document.exitFullscreen?.();
    reset();
    lockScroll(false);
  });

  render();
})();
