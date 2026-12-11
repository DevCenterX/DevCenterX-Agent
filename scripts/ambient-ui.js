(() => {
  const boot = () => {
    const root = document.documentElement;
    const controls = [...document.querySelectorAll('[data-motion-toggle]')];
    if (!controls.length) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let paused = Boolean(reducedMotion?.matches);
    try {
      if (localStorage.getItem('dcx-motion-paused') === 'true') paused = true;
      if (localStorage.getItem('dcx-motion-paused') === 'false' && !reducedMotion?.matches) paused = false;
    } catch (_) {
      // The current page can still control motion without storage.
    }

    const update = () => {
      root.dataset.motionPaused = String(paused);
      controls.forEach(control => {
        control.setAttribute('aria-pressed', String(paused));
        control.setAttribute('aria-label', paused ? 'Reanudar animaciones' : 'Pausar animaciones');
        const icon = control.querySelector('i');
        if (icon) icon.className = paused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
        const label = control.querySelector('span');
        if (label) label.textContent = paused ? 'Movimiento pausado' : 'Movimiento activo';
      });
    };

    controls.forEach(control => {
      control.addEventListener('click', () => {
        paused = !paused;
        try {
          localStorage.setItem('dcx-motion-paused', String(paused));
        } catch (_) {
          // Keep the current session responsive if local storage is unavailable.
        }
        update();
      });
    });

    reducedMotion?.addEventListener?.('change', event => {
      if (event.matches) {
        paused = true;
        update();
      }
    });

    update();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
