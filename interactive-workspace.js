const DCX_PREVIEW_SHIM = '<script>(function(){try{window.localStorage.getItem("__dcx");}catch(e){var m={};var s={getItem:function(k){return k in m?m[k]:null;},setItem:function(k,v){m[k]=String(v);},removeItem:function(k){delete m[k];},clear:function(){m={};},key:function(i){return Object.keys(m)[i]||null;}};Object.defineProperty(s,"length",{get:function(){return Object.keys(m).length;}});try{Object.defineProperty(window,"localStorage",{value:s});Object.defineProperty(window,"sessionStorage",{value:s});}catch(_){}}})();<\/script>';
function dcxPreviewDocument(code){const html=String(code||'');return /<head[^>]*>/i.test(html)?html.replace(/<head[^>]*>/i,'$&'+DCX_PREVIEW_SHIM):DCX_PREVIEW_SHIM+html;}
/* Interactive in-page workspace preview for DevCenterX landing */
(() => {
  const initWorkspace = () => {
    const workspace = document.querySelector('[data-suite-shell]');
    if (!workspace) return;

    const navItems = Array.from(workspace.querySelectorAll('[data-suite-nav]'));
    const views = Array.from(workspace.querySelectorAll('[data-suite-panel]'));
    const breadcrumb = workspace.querySelector('[data-suite-current-label]');
    const themeLabel = workspace.querySelector('[data-suite-theme-label]');
    const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const viewLabels = {
      inicio: 'Inicio',
      programar: 'Programar',
      chat: 'Chat IA',
      docs: 'Docs',
      apps: 'Mis apps'
    };

    const setView = (name) => {
      if (!viewLabels[name]) return;
      navItems.forEach((item) => {
        const active = item.dataset.suiteNav === name;
        item.classList.toggle('active', active);
        if (active) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
      views.forEach((view) => {
        view.hidden = view.dataset.suitePanel !== name;
      });
      if (breadcrumb) breadcrumb.textContent = viewLabels[name];
      workspace.dataset.activeView = name;
      if (name === 'programar') runCodePreview();
    };

    navItems.forEach((item) => {
      item.addEventListener('click', () => setView(item.dataset.suiteNav));
    });

    workspace.querySelectorAll('[data-suite-go]').forEach((button) => {
      button.addEventListener('click', () => setView(button.dataset.suiteGo));
    });

    const updateThemeLabel = () => {
      if (themeLabel) themeLabel.textContent = themeQuery.matches ? 'Oscuro automático' : 'Claro automático';
    };
    updateThemeLabel();
    if (typeof themeQuery.addEventListener === 'function') {
      themeQuery.addEventListener('change', updateThemeLabel);
    } else if (typeof themeQuery.addListener === 'function') {
      themeQuery.addListener(updateThemeLabel);
    }

    const codeEditor = workspace.querySelector('[data-code-editor]');
    const codePreview = workspace.querySelector('[data-code-preview]');
    const codeStatus = workspace.querySelector('[data-code-status]');
    const initialCode = codeEditor ? codeEditor.value : '';

    function runCodePreview() {
      if (!codeEditor || !codePreview) return;
      codePreview.srcdoc = dcxPreviewDocument(codeEditor.value);
      if (codeStatus) codeStatus.textContent = 'Vista actualizada';
    }

    const runButton = workspace.querySelector('[data-code-run]');
    const resetButton = workspace.querySelector('[data-code-reset]');
    if (runButton) runButton.addEventListener('click', runCodePreview);
    if (resetButton) {
      resetButton.addEventListener('click', () => {
        codeEditor.value = initialCode;
        runCodePreview();
      });
    }

    const chatTranscript = workspace.querySelector('[data-chat-transcript]');
    const chatForm = workspace.querySelector('[data-chat-form]');
    const chatInput = workspace.querySelector('[data-chat-input]');

    const addChatMessage = (role, message) => {
      if (!chatTranscript) return;
      const item = document.createElement('div');
      item.className = 'demo-chat-message' + (role === 'user' ? ' demo-chat-message--user' : '');
      const label = document.createElement('small');
      label.textContent = role === 'user' ? 'Tú' : 'DevCenterX · demo';
      const bubble = document.createElement('div');
      bubble.className = 'demo-chat-bubble';
      bubble.textContent = message;
      item.append(label, bubble);
      chatTranscript.append(item);
      chatTranscript.scrollTop = chatTranscript.scrollHeight;
    };

    const makeDemoReply = (message) => {
      const text = message.toLowerCase();
      if (/(web|página|sitio|landing|tienda)/.test(text)) {
        return 'Puedo organizarlo así: estructura adaptable, diseño visual y una vista previa ejecutable. Abre Programar para editar el resultado.';
      }
      if (/(document|pdf|guía|manual|reporte)/.test(text)) {
        return 'Prepararía el contenido, lo ordenaría por secciones y lo dejaría editable. Entra a Docs para modificarlo y descargarlo.';
      }
      if (/(código|codigo|html|css|javascript|app|aplicación)/.test(text)) {
        return 'Vamos a convertirlo en una plantilla editable. En Programar puedes modificar el HTML y ejecutar el resultado aquí mismo.';
      }
      return 'Solicitud recibida. En esta vista de demostración puedo mostrar el flujo; usa Programar, Docs o Mis apps para probar cada herramienta dentro del panel.';
    };

    const sendChatMessage = (message) => {
      const clean = String(message || '').trim();
      if (!clean) return;
      addChatMessage('user', clean);
      addChatMessage('assistant', makeDemoReply(clean));
    };

    if (chatForm) {
      chatForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const message = chatInput ? chatInput.value : '';
        sendChatMessage(message);
        if (chatInput) chatInput.value = '';
        if (chatInput) chatInput.focus();
      });
    }

    const requestForm = workspace.querySelector('[data-demo-request-form]');
    if (requestForm) {
      requestForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = requestForm.querySelector('input');
        const request = input ? input.value.trim() : '';
        if (!request) return;
        setView('chat');
        sendChatMessage(request);
        if (input) input.value = '';
      });
    }

    const docEditor = workspace.querySelector('[data-doc-editor]');
    const docTitle = workspace.querySelector('[data-doc-title]');
    const docPreview = workspace.querySelector('[data-doc-preview]');
    const docInitial = docEditor ? docEditor.value : '';
    const titleInitial = docTitle ? docTitle.value : 'Guía del proyecto';

    const updateDocPreview = () => {
      if (!docPreview || !docEditor) return;
      const lines = docEditor.value.split(/\r?\n/);
      docPreview.replaceChildren();
      lines.forEach((line) => {
        const row = document.createElement(line.startsWith('# ') ? 'h3' : line.startsWith('## ') ? 'h4' : 'p');
        row.textContent = line.replace(/^#{1,2}\s*/, '') || ' ';
        docPreview.append(row);
      });
    };
    if (docEditor) docEditor.addEventListener('input', updateDocPreview);
    if (docTitle) docTitle.addEventListener('input', () => {
      const docHeading = workspace.querySelector('[data-doc-preview-title]');
      if (docHeading) docHeading.textContent = docTitle.value || 'Documento sin título';
    });
    updateDocPreview();

    const docReset = workspace.querySelector('[data-doc-reset]');
    if (docReset) {
      docReset.addEventListener('click', () => {
        if (docEditor) docEditor.value = docInitial;
        if (docTitle) docTitle.value = titleInitial;
        const docHeading = workspace.querySelector('[data-doc-preview-title]');
        if (docHeading) docHeading.textContent = titleInitial;
        updateDocPreview();
      });
    }

    const docDownload = workspace.querySelector('[data-doc-download]');
    if (docDownload) {
      docDownload.addEventListener('click', () => {
        const title = (docTitle && docTitle.value.trim()) || 'documento';
        const content = '# ' + title + '\n\n' + (docEditor ? docEditor.value : '');
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = title.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-').replace(/^-|-$/g, '') + '.md';
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }

    const appCards = Array.from(workspace.querySelectorAll('[data-app-card]'));
    const appSearch = workspace.querySelector('[data-app-search]');
    const appEmpty = workspace.querySelector('[data-app-empty]');
    if (appSearch) {
      appSearch.addEventListener('input', () => {
        const query = appSearch.value.trim().toLowerCase();
        let visible = 0;
        appCards.forEach((card) => {
          const matches = card.textContent.toLowerCase().includes(query);
          card.hidden = !matches;
          if (matches) visible += 1;
        });
        if (appEmpty) appEmpty.hidden = visible !== 0;
      });
    }

    const appDetails = workspace.querySelector('[data-app-detail]');
    const appList = workspace.querySelector('[data-app-list]');
    const appDetailTitle = workspace.querySelector('[data-app-detail-title]');
    const appDetailDescription = workspace.querySelector('[data-app-detail-description]');
    const appDetailFrame = workspace.querySelector('[data-app-detail-frame]');
    const appTemplates = {
      dashboard: {
        title: 'Panel de proyectos',
        description: 'Una vista de muestra para organizar proyectos.',
        html: '<!doctype html><html lang="es"><meta charset="utf-8"><style>body{margin:0;padding:24px;font:14px system-ui;background:#f4f7fb;color:#172337}header{display:flex;justify-content:space-between;align-items:center;gap:12px}small{color:#728096}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:22px}.cards div{min-width:0;padding:15px;border:1px solid #e1e7ef;border-radius:10px;background:white}strong{display:block;font-size:17px;margin-top:8px;color:#216bd5}</style><header><b>Proyectos de muestra</b><small>Contenido ficticio</small></header><section class="cards"><div><small>01 · WEB</small><strong>Portfolio</strong></div><div><small>02 · APP</small><strong>Gestión</strong></div><div><small>03 · UI</small><strong>Identidad</strong></div></section></html>'
      },
      portfolio: {
        title: 'Portfolio creativo',
        description: 'Una página personal con proyectos destacados.',
        html: '<!doctype html><html lang="es"><meta charset="utf-8"><style>body{margin:0;padding:28px;font:15px system-ui;background:#111827;color:#f7f8fb}small{color:#aab5c5}h1{font-size:38px;max-width:440px;margin:16px 0}section{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}article{padding:20px;border-radius:12px;background:#202d40}</style><small>PORTFOLIO / 2026</small><h1>Diseño ideas que se convierten en productos.</h1><section><article>Proyecto uno</article><article>Proyecto dos</article></section></html>'
      },
      tasks: {
        title: 'Gestor de tareas',
        description: 'Organiza pendientes y prioridades.',
        html: '<!doctype html><html lang="es"><meta charset="utf-8"><style>body{padding:24px;font:14px system-ui;background:#f4f7fb;color:#172337}main{max-width:420px;margin:auto}label{display:block;padding:13px;margin:9px 0;border:1px solid #dce4ee;border-radius:9px;background:white}</style><main><h2>Mi semana</h2><label>✓ Diseñar la interfaz</label><label>○ Preparar documentación</label><label>○ Publicar la versión</label></main></html>'
      }
    };

    const closeAppDetail = () => {
      if (appDetails) appDetails.hidden = true;
      if (appList) appList.hidden = false;
    };

    const openAppPreview = (name) => {
      const app = appTemplates[name];
      if (!app || !appDetails || !appList) return false;
      if (appDetailTitle) appDetailTitle.textContent = app.title;
      if (appDetailDescription) appDetailDescription.textContent = app.description;
      if (appDetailFrame) appDetailFrame.srcdoc = dcxPreviewDocument(app.html);
      const useButton = workspace.querySelector('[data-app-use]');
      if (useButton) useButton.dataset.appUse = name;
      appList.hidden = true;
      appDetails.hidden = false;
      return true;
    };

    workspace.querySelectorAll('[data-app-preview]').forEach((button) => {
      button.addEventListener('click', () => openAppPreview(button.dataset.appPreview));
    });
    workspace.querySelectorAll('[data-app-back]').forEach((button) => {
      button.addEventListener('click', closeAppDetail);
    });
    workspace.querySelectorAll('[data-app-use]').forEach((button) => {
      button.addEventListener('click', () => {
        const app = appTemplates[button.dataset.appUse];
        if (!app || !codeEditor) return;
        codeEditor.value = app.html;
        runCodePreview();
        closeAppDetail();
        setView('programar');
      });
    });

    document.querySelectorAll('[data-workspace-example]').forEach((button) => {
      button.addEventListener('click', () => {
        setView('apps');
        if (!openAppPreview(button.dataset.workspaceExample)) return;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        workspace.closest('.product-window')?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      });
    });

    setView('inicio');
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWorkspace, { once: true });
  } else {
    initWorkspace();
  }
})();