(() => {
  const dialog = document.getElementById("eco-detail");
  if (!dialog) return;

  const openers = document.querySelectorAll("[data-eco-open]");
  const closers = dialog.querySelectorAll("[data-eco-close]");
  const scenes = [...dialog.querySelectorAll("[data-scene]")];
  const fill = dialog.querySelector("[data-player-fill]");
  const track = dialog.querySelector("[data-player-track]");
  const time = dialog.querySelector("[data-player-time]");
  const counter = dialog.querySelector("[data-player-count]");
  const toggle = dialog.querySelector("[data-player-toggle]");
  const replay = dialog.querySelector("[data-player-replay]");

  const SCENE_MS = 4000;
  const total = scenes.length * SCENE_MS;
  let elapsed = 0;
  let playing = false;
  let raf = 0;
  let last = 0;

  const pad = (n) => String(n).padStart(2, "0");
  const clock = (ms) => {
    const s = Math.round(ms / 1000);
    return Math.floor(s / 60) + ":" + pad(s % 60);
  };

  function render() {
    const progress = Math.min(1, elapsed / total);
    if (fill) fill.style.width = (progress * 100).toFixed(2) + "%";
    if (track) track.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    if (time) time.textContent = clock(elapsed) + " / " + clock(total);
    const index = Math.min(scenes.length - 1, Math.floor(elapsed / SCENE_MS));
    scenes.forEach((scene, i) => scene.classList.toggle("is-active", i === index));
    if (counter) counter.textContent = pad(index + 1) + " / " + pad(scenes.length);
  }

  function setToggleState(state) {
    if (!toggle) return;
    toggle.dataset.state = state;
    toggle.setAttribute("aria-label", state === "playing" ? "Pausar" : "Reproducir");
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

  function play() {
    if (elapsed >= total) elapsed = 0;
    playing = true;
    last = performance.now();
    setToggleState("playing");
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    setToggleState("paused");
    if (toggle) toggle.setAttribute("aria-label", elapsed >= total ? "Reproducir de nuevo" : "Reproducir");
  }

  toggle?.addEventListener("click", () => {
    if (playing) stop();
    else play();
  });

  replay?.addEventListener("click", () => {
    elapsed = 0;
    render();
    play();
  });

  function lockScroll(locked) {
    document.documentElement.style.overflow = locked ? "hidden" : "";
  }

  openers.forEach((button) => {
    button.addEventListener("click", () => {
      if (dialog.open) return;
      elapsed = 0;
      render();
      lockScroll(true);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      play();
    });
  });

  closers.forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    stop();
    elapsed = 0;
    render();
    lockScroll(false);
  });

  render();
})();
