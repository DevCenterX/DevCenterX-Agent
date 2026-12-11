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
      title: 'Ideas claras. Proyectos que destacan.',
      description: 'Diseña, construye y publica desde un mismo espacio.'
    },
    chat: {
      title: 'Resuelve ideas con IA.',
      description: 'Pregunta, conversa y avanza con contexto.'
    },
    docs: {
      title: 'Todo tu trabajo, en orden.',
      description: 'Crea documentos listos para compartir.'
    }
  };

  const modeButtons = [...document.querySelectorAll('.product-mode-tab')];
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


  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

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
