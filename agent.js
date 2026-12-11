document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('landingMenuToggle');
  const nav = document.getElementById('landingNav');

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar navegación' : 'Abrir navegación');
      const icon = menuToggle.querySelector('i');
      if (icon) icon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', 'Abrir navegación');
        const icon = menuToggle.querySelector('i');
        if (icon) icon.className = 'fa-solid fa-bars';
      });
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', 'Abrir navegación');
        const icon = menuToggle.querySelector('i');
        if (icon) icon.className = 'fa-solid fa-bars';
      }
    });
  }

  const demoModes = {
    programar: {
      prompt: 'Crea una página para presentar mi portafolio y organizar mis proyectos.',
      title: 'Mis proyectos, en un solo lugar',
      description: 'Una página para mostrar mi trabajo y compartir mis ideas.'
    },
    chat: {
      prompt: 'Explícame cómo organizar este proyecto y revisa posibles errores.',
      title: 'Aclara tus dudas técnicas',
      description: 'Conversa sobre el código y entiende cómo continuar.'
    },
    docs: {
      prompt: 'Prepara un documento para ordenar los objetivos y tareas del proyecto.',
      title: 'Organiza la información',
      description: 'Reúne notas y contenido para tu próximo documento.'
    }
  };

  const modeButtons = [...document.querySelectorAll('.product-mode-tab')];
  const demoPrompt = document.getElementById('demoPrompt');
  const demoPreviewTitle = document.getElementById('demoPreviewTitle');
  const demoPreviewDescription = document.getElementById('demoPreviewDescription');

  modeButtons.forEach(button => {
    button.addEventListener('click', () => {
      const mode = button.dataset.mode;
      const content = demoModes[mode];
      if (!content) return;

      modeButtons.forEach(item => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-selected', String(active));
      });

      if (demoPrompt) demoPrompt.textContent = content.prompt;
      if (demoPreviewTitle) demoPreviewTitle.textContent = content.title;
      if (demoPreviewDescription) demoPreviewDescription.textContent = content.description;
      const demoPanel = document.getElementById('productDemoPanel');
      if (demoPanel) demoPanel.setAttribute('aria-labelledby', button.id);
      const demoContent = document.querySelector('.product-demo-content');
      if (demoContent) {
        demoContent.classList.remove('demo-refresh');
        void demoContent.offsetWidth;
        demoContent.classList.add('demo-refresh');
      }
    });
  });

  document.querySelectorAll('.faq-question').forEach(button => {
    button.addEventListener('click', () => {
      const item = button.closest('.faq-item');
      const answer = item?.querySelector('.faq-answer');
      if (!item || !answer) return;

      const shouldOpen = !item.classList.contains('is-open');
      item.classList.toggle('is-open', shouldOpen);
      button.setAttribute('aria-expanded', String(shouldOpen));
      answer.hidden = !shouldOpen;
    });
  });

  const animatedElements = [...document.querySelectorAll('[data-enter]')];
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver !== 'function') {
    animatedElements.forEach(element => {
      element.style.opacity = '1';
      element.style.transform = 'none';
    });
  }
});


  // The visitor can pause decorative movement; reduced-motion remains authoritative.
  const motionToggle = document.getElementById('motionToggle');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPausedMotion = false;
  try {
    userPausedMotion = localStorage.getItem('dcx_motion_paused') === 'true';
  } catch (_) {}

  const syncMotionState = () => {
    const systemReduced = motionQuery.matches;
    const paused = systemReduced || userPausedMotion;
    if (paused) document.documentElement.setAttribute('data-motion-paused', 'true');
    else document.documentElement.removeAttribute('data-motion-paused');

    if (paused) {
      const productCard = document.querySelector('#heroProductStage .product-window');
      if (productCard) {
        productCard.style.setProperty('--dcx-tilt-x', '0deg');
        productCard.style.setProperty('--dcx-tilt-y', '0deg');
      }
    }

    if (motionToggle) {
      motionToggle.disabled = systemReduced;
      motionToggle.setAttribute('aria-pressed', String(paused));
      motionToggle.setAttribute('aria-label', systemReduced
        ? 'El movimiento está reducido por la configuración del sistema'
        : paused ? 'Reanudar animaciones decorativas' : 'Pausar animaciones decorativas');
      const icon = motionToggle.querySelector('i');
      const label = motionToggle.querySelector('span');
      if (icon) icon.className = systemReduced || paused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
      if (label) label.textContent = systemReduced ? 'Movimiento reducido' : paused ? 'Reanudar movimiento' : 'Pausar movimiento';
    }
  };

  syncMotionState();
  if (motionToggle) {
    motionToggle.addEventListener('click', () => {
      if (motionQuery.matches) return;
      userPausedMotion = !userPausedMotion;
      try { localStorage.setItem('dcx_motion_paused', String(userPausedMotion)); } catch (_) {}
      syncMotionState();
    });
  }
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', syncMotionState);
  }

  // A restrained 3D response makes the product preview feel tangible without a render loop.
  const heroStage = document.getElementById('heroProductStage');
  const productWindow = heroStage?.querySelector('.product-window');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (heroStage && productWindow && finePointer && !motionQuery.matches) {
    heroStage.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || document.documentElement.hasAttribute('data-motion-paused')) return;
      const bounds = heroStage.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      productWindow.style.setProperty('--dcx-tilt-x', (x * 4.5).toFixed(2) + 'deg');
      productWindow.style.setProperty('--dcx-tilt-y', (y * -4.5).toFixed(2) + 'deg');
    }, { passive: true });
    heroStage.addEventListener('pointerleave', () => {
      productWindow.style.setProperty('--dcx-tilt-x', '0deg');
      productWindow.style.setProperty('--dcx-tilt-y', '0deg');
    }, { passive: true });
  }

  // Reveal content as it enters the viewport instead of animating the entire page at once.
  const revealTargets = [...document.querySelectorAll(
    '.capability-item, .workflow-steps > li, .tools-list > a, .faq-item'
  )];
  if (motionQuery.matches || typeof IntersectionObserver !== 'function') {
    revealTargets.forEach(element => element.classList.add('is-revealed'));
  } else {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -36px 0px' });

    revealTargets.forEach((element, index) => {
      element.classList.add('will-reveal');
      element.style.setProperty('--reveal-delay', (Math.min(index % 4, 3) * 65) + 'ms');
      revealObserver.observe(element);
    });
  }
