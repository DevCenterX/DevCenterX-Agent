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
