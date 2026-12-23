/* DevCenterX · Movimiento 2026 para la app y la portada del agente.
   Sobrio, corto y con intención. Solo transform y opacity.
   Cada efecto se dispara una vez. Con prefers-reduced-motion todo
   aparece ya colocado y sin esperas. */
(() => {
  const root = document.documentElement;
  if (!root.matches('[data-dcx-layout="landing"]')) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const supportsObserver = 'IntersectionObserver' in window;

  const revealSelectors = [
    '.lower-tech-intro',
    '.lower-tech-content',
    '.lower-section-heading',
    '.lower-section-heading--flow',
    '.capability-bento > .capability-feature',
    '.workflow-track > .workflow-track-step',
    '.example-grid > .example-card',
    '.lower-close-inner > *',
    '.landing-footer .footer-directory > *'
  ];
  const splitSelectors = [
    '.landing-hero h1',
    '.lower-section-heading h2',
    '.lower-tech-intro h2',
    '.faq-intro h2',
    '.landing-close h2'
  ];
  const glowSelectors = [
    '.capability-feature',
    '.example-card'
  ];

  function markAllVisible() {
    root.classList.remove('motion-ready');
    document.querySelectorAll('[data-reveal], [data-draw], [data-split]').forEach((el) => {
      el.classList.add('is-visible');
    });
    document.querySelectorAll('.mwi').forEach((word) => { word.style.opacity = '1'; word.style.transform = 'none'; });
  }

  if (reduce.matches || !supportsObserver) {
    markAllVisible();
    return;
  }

  root.classList.add('motion-ready');

  const addUnique = (list, selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (!list.includes(el)) list.push(el);
    });
  };

  // 1 · Revelado escalonado al entrar en vista
  const revealTargets = [];
  revealSelectors.forEach((selector) => addUnique(revealTargets, selector));
  revealTargets.forEach((el) => el.setAttribute('data-reveal', ''));

  const groups = new Map();
  revealTargets.forEach((el) => {
    const group = el.closest('.capability-bento, .workflow-track, .example-grid, .footer-directory, .lower-close-inner');
    if (!group || group === el) return;
    const list = groups.get(group) || [];
    list.push(el);
    groups.set(group, list);
  });
  groups.forEach((list) => {
    list.forEach((el, index) => {
      el.style.setProperty('--reveal-delay', Math.min(index, 6) * 60 + 'ms');
    });
  });

  // 2 · Titulares con máscara: cada palabra entra en su propio recorte
  const splitTargets = [];
  splitSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((heading) => {
      if (heading.hasAttribute('data-split') || heading.closest('.product-window')) return;
      heading.setAttribute('data-split', '');
      splitTargets.push(heading);
    });
  });

  splitTargets.forEach((heading) => {
    const text = (heading.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    const words = text.split(' ');
    if (words.length < 2) return;
    heading.setAttribute('aria-label', text);
    heading.textContent = '';
    const fragment = document.createDocumentFragment();
    words.forEach((word, index) => {
      const outer = document.createElement('span');
      outer.className = 'mw';
      outer.setAttribute('aria-hidden', 'true');
      outer.style.setProperty('--w', String(Math.min(index, 6)));
      const inner = document.createElement('span');
      inner.className = 'mwi';
      inner.textContent = word;
      outer.appendChild(inner);
      fragment.appendChild(outer);
      if (index < words.length - 1) fragment.appendChild(document.createTextNode(' '));
    });
    heading.appendChild(fragment);
  });

  // 3 · Línea de acento que se dibuja al entrar en vista
  const ruleHosts = [
    ['.landing-hero .hero-copy', 'h1', 'after'],
    ['.lower-section-heading', 'h2', 'after'],
    ['.lower-tech-intro', 'h2', 'after'],
    ['.faq-intro', 'h2', 'after'],
    ['.lower-close-copy', 'h2', 'after']
  ];
  const drawTargets = [];
  ruleHosts.forEach(([hostSelector, headingSelector, position]) => {
    document.querySelectorAll(hostSelector).forEach((host) => {
      if (host.querySelector(':scope > .draw-rule')) return;
      const heading = host.querySelector(headingSelector);
      if (!heading) return;
      const rule = document.createElement('span');
      rule.className = 'draw-rule';
      rule.setAttribute('data-draw', '');
      rule.setAttribute('aria-hidden', 'true');
      if (position === 'after') heading.insertAdjacentElement('afterend', rule);
      else host.appendChild(rule);
      drawTargets.push(rule);
    });
  });

  const targets = [...revealTargets, ...splitTargets, ...drawTargets];
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

  targets.forEach((el) => revealObserver.observe(el));

  // 4 · Halo que sigue al cursor (solo puntero fino, un rAF por movimiento)
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (finePointer.matches) {
    const glowTargets = [];
    glowSelectors.forEach((selector) => addUnique(glowTargets, selector));
    glowTargets.forEach((el) => {
      el.setAttribute('data-glow', '');
      let frame = 0;
      let x = 0;
      let y = 0;
      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        x = event.clientX - rect.left;
        y = event.clientY - rect.top;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          el.style.setProperty('--gx', x.toFixed(0) + 'px');
          el.style.setProperty('--gy', y.toFixed(0) + 'px');
        });
      }, { passive: true });
    });
  }

  const onPreferenceChange = (event) => {
    if (!event.matches) return;
    revealObserver.disconnect();
    markAllVisible();
  };
  if (typeof reduce.addEventListener === 'function') reduce.addEventListener('change', onPreferenceChange);
})();
