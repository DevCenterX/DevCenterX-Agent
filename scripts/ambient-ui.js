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

/* Navegación inferior en celular para las secciones de la app.
   No aparece en landing, login, Chat ni Programar (pantallas completas). */
(() => {
  const routes = [
    { href: '/dashboard/', label: 'Inicio', match: /^\/dashboard\/?/, icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>' },
    { href: '/Programar/', label: 'Programar', match: /^\/Programar\/?/, icon: '<polyline points="8 6 3 12 8 18"/><polyline points="16 6 21 12 16 18"/>' },
    { href: '/chat/', label: 'Chat', match: /^\/chat\/?/, icon: '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/>' },
    { href: '/Apps/', label: 'Apps', match: /^\/(Apps|Published-apps)\/?/, icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
    { href: '/Ajustes/', label: 'Ajustes', match: /^\/(Ajustes|account|Usage)\/?/, icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>' },
  ];
  const appRoutes = /^\/(dashboard|Apps|Published-apps|Usage|Ajustes|account|docs)\/?/;
  const boot = () => {
    if (!appRoutes.test(window.location.pathname)) return;
    if (document.querySelector('.dcx-mobile-nav')) return;
    const nav = document.createElement('nav');
    nav.className = 'dcx-mobile-nav';
    nav.setAttribute('aria-label', 'Navegación principal');
    routes.forEach((route) => {
      const link = document.createElement('a');
      link.href = route.href;
      if (route.match.test(window.location.pathname)) link.setAttribute('aria-current', 'page');
      link.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + route.icon + '</svg><span>' + route.label + '</span>';
      nav.appendChild(link);
    });
    document.body.appendChild(nav);
    document.body.classList.add('dcx-has-mobile-nav');
    /* La barra sigue el fondo real de la página, no una clase supuesta. */
    const syncNavTheme = () => {
      const bg = getComputedStyle(document.body).backgroundColor;
      const match = bg.match(/\d+(\.\d+)?/g);
      if (!match) return;
      const [r, g, b] = match.map(Number);
      const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      nav.classList.toggle('dcx-mobile-nav--light', luminance > 0.55);
    };
    syncNavTheme();
    new MutationObserver(syncNavTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', () => setTimeout(syncNavTheme, 60));
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
