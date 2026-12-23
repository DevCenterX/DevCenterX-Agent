/**
 * DevCenterX - Apps & Files Dashboard Script
 * Unifies User Projects, Code Apps, Generated Docs, and Published Apps.
 */

(function () {
  // DOM Elements
  const appsGrid = document.getElementById('appsGrid');
  const emptyState = document.getElementById('appsEmptyState');
  const loadingState = document.getElementById('appsLoadingState');
  const searchInput = document.getElementById('appsSearchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const sortSelect = document.getElementById('appsSortSelect');
  const filterTabs = document.querySelectorAll('.filter-tab');
  
  // Counters
  const countAll = document.getElementById('countAll');
  const countProjects = document.getElementById('countProjects');
  const countDocs = document.getElementById('countDocs');
  const countPublished = document.getElementById('countPublished');
  const userAppsCount = document.getElementById('userAppsCount');
  const userPlanTitle = document.getElementById('userPlanTitle');
  const accountText = document.getElementById('accountText');

  // Modal Elements
  const itemDetailModal = document.getElementById('itemDetailModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalTitle = document.getElementById('modalTitle');
  const modalTypeBadge = document.getElementById('modalTypeBadge');
  const modalIconWrapper = document.getElementById('modalIconWrapper');
  const modalDate = document.getElementById('modalDate');
  const modalId = document.getElementById('modalId');
  const modalDescription = document.getElementById('modalDescription');
  const modalActionOpen = document.getElementById('modalActionOpen');
  const modalActionOpenText = document.getElementById('modalActionOpenText');
  const modalActionDownload = document.getElementById('modalActionDownload');
  const modalActionDelete = document.getElementById('modalActionDelete');

  // Action buttons
  const quickCreateAppBtn = document.getElementById('quickCreateAppBtn');
  const quickCreateDocBtn = document.getElementById('quickCreateDocBtn');
  const emptyCreateAppBtn = document.getElementById('emptyCreateAppBtn');
  const emptyCreateDocBtn = document.getElementById('emptyCreateDocBtn');
  const mainCreateBtn = document.getElementById('mainCreateBtn');

  // State
  let allItems = [];
  let currentFilter = 'all';
  let searchQuery = '';
  let currentSort = 'recent';
  let selectedItem = null;

  // Setup sidebar and basic controls
  setupSidebarAndTheme();
  setupGlobalActions();

  // Load and Render Data
  initData();

  // ==================== SIDEBAR & THEME ====================
  function setupSidebarAndTheme() {
    const sidebar = document.getElementById('mainSidebar');
    const mainContent = document.querySelector('.main-content');
    const sidebarCollapsedControls = document.getElementById('sidebarCollapsedControls');
    const sidebarOpenBtn = document.getElementById('sidebarOpenBtn');
    const searchBtn = document.querySelector('.search-btn');
    const optionsBtn = document.getElementById('optionsBtn');
    const logoBtn = document.getElementById('logoBtn');
    const logoMenu = document.getElementById('logoMenu');
    const menuAccount = document.getElementById('menuAccount');
    const menuHelp = document.getElementById('menuHelp');
    const menuLogout = document.getElementById('menuLogout');
    const themeIcons = document.querySelectorAll('.theme-icon');

    function closeSidebar() {
      if (sidebar) sidebar.classList.add('sidebar-hidden');
      if (mainContent) mainContent.classList.add('sidebar-hidden');
      if (sidebarCollapsedControls) sidebarCollapsedControls.style.display = 'flex';
    }

    function openSidebar() {
      if (sidebar) sidebar.classList.remove('sidebar-hidden');
      if (mainContent) mainContent.classList.remove('sidebar-hidden');
      if (sidebarCollapsedControls) sidebarCollapsedControls.style.display = 'none';
    }

    if (window.innerWidth <= 768) closeSidebar();
    if (searchBtn) searchBtn.addEventListener('click', closeSidebar);
    if (sidebarOpenBtn) sidebarOpenBtn.addEventListener('click', openSidebar);
    if (optionsBtn) optionsBtn.addEventListener('click', () => window.location.href = '/account');

    if (logoBtn && logoMenu) {
      logoBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        logoMenu.classList.toggle('active');
      });
      document.addEventListener('click', (e) => {
        if (!logoMenu.contains(e.target) && e.target !== logoBtn) {
          logoMenu.classList.remove('active');
        }
      });
    }

    if (menuAccount) menuAccount.addEventListener('click', () => window.location.href = '/account');
    if (menuHelp) menuHelp.addEventListener('click', () => window.open('https://github.com/DevCenterX-Agent/docs', '_blank', 'noopener,noreferrer'));
    if (menuLogout) {
      menuLogout.addEventListener('click', () => {
        if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
          try {
            const keys = [
              'devcenter_user_id','devcenter_isLoggedIn','devcenter_user','devcenter_user_name',
              'devcenter_email','devcenter_avatar','devcenter_plan','devcenter_limit',
              'devcenter_login_time','devcenter_datos','devcenter_session','supabase_nombrepersona'
            ];
            keys.forEach(k => localStorage.removeItem(k));
          } catch (e) {}
          window.location.href = '/agent.html';
        }
      });
    }

    function applyTheme(theme) {
      document.documentElement.classList.remove('dark-theme', 'light-theme');
      document.body.classList.remove('dark-theme', 'light-theme');
      if (theme === 'light') {
        document.documentElement.classList.add('light-theme');
        document.body.classList.add('light-theme');
      } else {
        document.documentElement.classList.add('dark-theme');
        document.body.classList.add('dark-theme');
      }
      themeIcons.forEach(ic => ic.classList.toggle('active', ic.dataset.theme === theme));
    }

    const savedTheme = localStorage.getItem('devcenter_theme') || ((window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark');
    applyTheme(savedTheme);

    themeIcons.forEach(icon => {
      icon.addEventListener('click', (e) => {
        e.stopPropagation();
        const theme = icon.dataset.theme;
        localStorage.setItem('devcenter_theme', theme);
        applyTheme(theme);
      });
    });

    // Populate user name in account badge
    const userName = localStorage.getItem('devcenter_user_name') || localStorage.getItem('devcenter_user') || 'Usuario';
    if (accountText) accountText.textContent = userName;
  }

  function setupGlobalActions() {
    const goToCreateApp = () => window.location.href = '/Programar/crear-app';
    const goToDocs = () => window.location.href = '/docs/';

    if (quickCreateAppBtn) quickCreateAppBtn.addEventListener('click', goToCreateApp);
    if (emptyCreateAppBtn) emptyCreateAppBtn.addEventListener('click', goToCreateApp);
    if (mainCreateBtn) mainCreateBtn.addEventListener('click', goToCreateApp);
    if (quickCreateDocBtn) quickCreateDocBtn.addEventListener('click', goToDocs);
    if (emptyCreateDocBtn) emptyCreateDocBtn.addEventListener('click', goToDocs);

    // Filter tabs
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentFilter = tab.dataset.filter;
        renderItems();
      });
    });

    // Search input with debounce
    let debounceTimer;
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const val = e.target.value.trim();
        if (clearSearchBtn) clearSearchBtn.style.display = val ? 'flex' : 'none';
        debounceTimer = setTimeout(() => {
          searchQuery = val.toLowerCase();
          renderItems();
        }, 150);
      });
    }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        if (searchInput) {
          searchInput.value = '';
          searchQuery = '';
          clearSearchBtn.style.display = 'none';
          renderItems();
        }
      });
    }

    // Sort select
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderItems();
      });
    }

    // Modal close
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (itemDetailModal) {
      itemDetailModal.addEventListener('click', (e) => {
        if (e.target === itemDetailModal) closeModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // ==================== DATA LOADING ====================
  async function initData() {
    if (loadingState) loadingState.style.display = 'flex';
    if (emptyState) emptyState.style.display = 'none';

    try {
      allItems = [];

      // 1. Load Local Projects
      const localProjects = loadLocalProjects();
      localProjects.forEach(p => {
        const id = p.id || p.numeroProyecto || p.projectId || `proj-${Date.now()}`;
        const title = p.title || p.titulo || p.name || p.nombre || 'Proyecto sin título';
        const description = p.description || p.descripcion || p.desc || 'Aplicación web creada en DevCenterX';
        const date = parseDate(p.updatedAt || p.createdAt || p.fecha);
        const status = p.status || p.estado || 'Privada';
        const isPublished = (status.toLowerCase().includes('public') || status.toLowerCase().includes('published'));

        allItems.push({
          id,
          title,
          description,
          date,
          category: isPublished ? 'published' : 'project',
          type: 'project',
          typeLabel: isPublished ? 'App Publicada' : 'Proyecto de Código',
          status,
          raw: p,
          url: isPublished && p.url ? p.url : `/Programar/?pid=${encodeURIComponent(id)}`
        });
      });

      // 2. Load Firestore Projects if logged in
      const uid = localStorage.getItem('devcenter_user_id');
      const isLogged = localStorage.getItem('devcenter_isLoggedIn') === 'true';

      if (isLogged && uid) {
        try {
          const appMod = await import('https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js');
          const firestoreMod = await import('https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js');
          const { initializeApp } = appMod;
          const { getFirestore, doc, getDoc } = firestoreMod;

          const firebaseConfig = {
            apiKey: "AIzaSyCsgsrFZ_nTMrtK69f6815I0Hcc1kTASHY",
            authDomain: "devcenter-agent-48c86.firebaseapp.com",
            projectId: "devcenter-agent-48c86",
            storageBucket: "devcenter-agent-48c86.firebasestorage.app",
            messagingSenderId: "911929994293",
            appId: "1:911929994293:web:1d08f68b4c507ee162557c"
          };

          if (!window.__DEVCENTER_FIREBASE_APP) {
            window.__DEVCENTER_FIREBASE_APP = initializeApp(firebaseConfig);
            window.__DEVCENTER_FIRESTORE = getFirestore(window.__DEVCENTER_FIREBASE_APP);
          }

          const db = window.__DEVCENTER_FIRESTORE;
          const snap = await getDoc(doc(db, 'proyectos', uid));

          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.proyectos)) {
              data.proyectos.forEach(p => {
                const id = p.id || p.numeroProyecto || p.projectId || `fs-${Math.random().toString(36).slice(2, 8)}`;
                // Avoid duplicating local projects
                if (!allItems.some(item => item.id === id)) {
                  const title = p.title || p.titulo || p.name || p.nombre || 'App en la nube';
                  const description = p.description || p.descripcion || 'Proyecto sincronizado con la nube';
                  const date = parseDate(p.updatedAt || p.createdAt || p.fecha);
                  const status = p.status || p.estado || 'Privada';
                  const isPublished = (status.toLowerCase().includes('public') || status.toLowerCase().includes('published'));

                  allItems.push({
                    id,
                    title,
                    description,
                    date,
                    category: isPublished ? 'published' : 'project',
                    type: 'project',
                    typeLabel: isPublished ? 'App Publicada' : 'Proyecto de Código',
                    status,
                    raw: p,
                    url: isPublished && p.url ? p.url : `/Programar/?pid=${encodeURIComponent(id)}`
                  });
                }
              });
            }
          }
        } catch (fsErr) {
          console.warn('Error cargando proyectos de Firestore:', fsErr);
        }
      }

      // 3. Load Generated Documents (Docs, PowerPoint, Excel, Word)
      const generatedDocs = loadGeneratedDocs();
      generatedDocs.forEach(doc => {
        const id = doc.id || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const title = doc.fileName || doc.title || 'Documento sin nombre';
        const docType = (doc.docType || 'word').toLowerCase();
        let typeLabel = 'Documento Word';
        let typeCategory = 'word';

        if (docType.includes('ppt') || docType.includes('powerpoint')) {
          typeLabel = 'Presentación PowerPoint';
          typeCategory = 'ppt';
        } else if (docType.includes('excel') || docType.includes('sheet') || docType.includes('xlsx')) {
          typeLabel = 'Hoja de Cálculo Excel';
          typeCategory = 'excel';
        }

        const date = parseDate(doc.timestamp || doc.updatedAt || doc.createdAt);

        allItems.push({
          id,
          title,
          description: doc.summary || `Archivo ${typeLabel} generado con Inteligencia Artificial.`,
          date,
          category: 'docs',
          type: typeCategory,
          typeLabel,
          status: 'Generado',
          raw: doc,
          url: '/docs/'
        });
      });

      // 4. Load Published Apps Registry (if any)
      const publishedApps = loadPublishedApps();
      publishedApps.forEach(pub => {
        const id = pub.id || pub.slug || `pub-${Date.now()}`;
        if (!allItems.some(item => item.id === id)) {
          allItems.push({
            id,
            title: pub.name || pub.title || 'App Publicada',
            description: pub.description || 'Despliegue activo en la nube',
            date: parseDate(pub.deployedAt || pub.updatedAt || pub.createdAt),
            category: 'published',
            type: 'published',
            typeLabel: 'App Publicada',
            status: 'En línea',
            raw: pub,
            url: pub.url || '#'
          });
        }
      });

      updateCounters();
      renderItems();
    } catch (e) {
      console.error('Error inicializando datos de Apps:', e);
    } finally {
      if (loadingState) loadingState.style.display = 'none';
    }
  }

  function loadLocalProjects() {
    try {
      const stored = localStorage.getItem('userProjects');
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function loadGeneratedDocs() {
    try {
      const stored = localStorage.getItem('devcenter_generated_docs');
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function loadPublishedApps() {
    try {
      const stored = localStorage.getItem('devcenter_published_apps');
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function parseDate(val) {
    if (!val) return new Date();
    if (val instanceof Date) return val;
    if (typeof val === 'number') return new Date(val);
    const parsed = new Date(val);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  function formatDate(d) {
    if (!d) return 'Reciente';
    return d.toLocaleString('es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // ==================== COUNTERS & RENDERING ====================
  function updateCounters() {
    const totalAll = allItems.length;
    const totalProjects = allItems.filter(i => i.category === 'project').length;
    const totalDocs = allItems.filter(i => i.category === 'docs').length;
    const totalPublished = allItems.filter(i => i.category === 'published').length;

    if (countAll) countAll.textContent = totalAll;
    if (countProjects) countProjects.textContent = totalProjects;
    if (countDocs) countDocs.textContent = totalDocs;
    if (countPublished) countPublished.textContent = totalPublished;

    const tabCountAll = document.getElementById('tabCountAll');
    const tabCountProjects = document.getElementById('tabCountProjects');
    const tabCountDocs = document.getElementById('tabCountDocs');
    const tabCountPublished = document.getElementById('tabCountPublished');

    if (tabCountAll) tabCountAll.textContent = totalAll;
    if (tabCountProjects) tabCountProjects.textContent = totalProjects;
    if (tabCountDocs) tabCountDocs.textContent = totalDocs;
    if (tabCountPublished) tabCountPublished.textContent = totalPublished;

    if (userAppsCount) userAppsCount.textContent = `${totalAll} creadas`;
  }

  function getFilteredItems() {
    return allItems.filter(item => {
      // Category filter
      if (currentFilter === 'projects' && item.category !== 'project') return false;
      if (currentFilter === 'docs' && item.category !== 'docs') return false;
      if (currentFilter === 'published' && item.category !== 'published') return false;

      // Search query filter
      if (searchQuery) {
        const titleMatch = item.title.toLowerCase().includes(searchQuery);
        const descMatch = item.description.toLowerCase().includes(searchQuery);
        const typeMatch = item.typeLabel.toLowerCase().includes(searchQuery);
        if (!titleMatch && !descMatch && !typeMatch) return false;
      }

      return true;
    });
  }

  function sortItems(items) {
    return items.sort((a, b) => {
      if (currentSort === 'recent') return b.date.getTime() - a.date.getTime();
      if (currentSort === 'oldest') return a.date.getTime() - b.date.getTime();
      if (currentSort === 'name_asc') return a.title.localeCompare(b.title);
      if (currentSort === 'name_desc') return b.title.localeCompare(a.title);
      if (currentSort === 'type') return a.typeLabel.localeCompare(b.typeLabel);
      return 0;
    });
  }

  function renderItems() {
    if (!appsGrid) return;
    appsGrid.innerHTML = '';

    const items = sortItems(getFilteredItems());

    if (items.length === 0) {
      appsGrid.style.display = 'none';
      if (emptyState) emptyState.style.display = 'flex';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';
    appsGrid.style.display = 'grid';

    const fragment = document.createDocumentFragment();

    items.forEach(item => {
      const card = createItemCard(item);
      fragment.appendChild(card);
    });

    appsGrid.appendChild(fragment);
  }

  function getCardIconSvg(type) {
    if (type === 'word') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
      `;
    }
    if (type === 'ppt') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
          <line x1="8" y1="21" x2="16" y2="21"/>
          <line x1="12" y1="17" x2="12" y2="21"/>
        </svg>
      `;
    }
    if (type === 'excel') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <line x1="3" y1="9" x2="21" y2="9"/>
          <line x1="9" y1="21" x2="9" y2="9"/>
        </svg>
      `;
    }
    if (type === 'published') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
      `;
    }
    // Default project / code
    return `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="16 18 22 12 16 6"></polyline>
        <polyline points="8 6 2 12 8 18"></polyline>
      </svg>
    `;
  }

  function createItemCard(item) {
    const card = document.createElement('article');
    card.className = 'app-catalog-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Abrir ${item.title}`);

    const iconHtml = getCardIconSvg(item.type);
    const dateFormatted = escapeHtml(formatDate(item.date));
    const allowedIconTypes = new Set(['project', 'word', 'powerpoint', 'excel', 'published']);
    const safeIconType = allowedIconTypes.has(item.type) ? item.type : 'project';
    const iconClass = `icon-${safeIconType}`;

    card.innerHTML = `
      <div class="app-catalog-header">
        <div class="app-catalog-icon-wrapper ${iconClass}">
          ${iconHtml}
        </div>
        <div class="app-catalog-meta">
          <h3 class="app-catalog-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
          <span class="app-catalog-badge">${escapeHtml(item.typeLabel)}</span>
        </div>
      </div>
      <p class="app-catalog-description">${escapeHtml(item.description)}</p>
      <div class="app-catalog-footer">
        <span>${dateFormatted}</span>
        <div class="app-catalog-actions">
          <button class="app-card-btn app-card-btn-open" title="Abrir">
            Abrir
          </button>
          <button class="app-card-btn app-card-btn-delete" title="Eliminar" aria-label="Eliminar">
            Eliminar
          </button>
        </div>
      </div>
    `;

    // Event listeners
    const openBtn = card.querySelector('.app-card-btn-open');
    const deleteBtn = card.querySelector('.app-card-btn-delete');

    if (openBtn) {
      openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleOpenItem(item);
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleDeleteItem(item);
      });
    }

    card.addEventListener('click', () => {
      openModal(item);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(item);
      }
    });

    return card;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ==================== ITEM ACTIONS ====================
  async function handleOpenItem(item) {
    if (!item) return;

    if (item.category === 'docs') {
      // Download or open generator
      if (item.raw && item.raw.data && window.DevCenterXDocGenerator) {
        try {
          const generator = window.DevCenterXDocGenerator;
          const typeKey = generator.normalizeDocType ? generator.normalizeDocType(item.type) : item.type;
          let blob;
          let ext = 'docx';

          if (typeKey === 'ppt' || typeKey === 'powerpoint') {
            blob = await generator.generatePptxBlob(item.raw.data);
            ext = 'pptx';
          } else if (typeKey === 'excel') {
            blob = await generator.generateExcelBlob(item.raw.data);
            ext = 'xlsx';
          } else {
            blob = await generator.generateWordBlob(item.raw.data);
            ext = 'docx';
          }

          generator.downloadBlob(blob, `${item.title}.${ext}`);
          return;
        } catch (err) {
          console.warn('Error descargando documento:', err);
        }
      }
      window.location.href = '/docs/';
      return;
    }

    if (item.url && item.url !== '#') {
      // Solo rutas propias o https: nunca javascript:/data: desde datos guardados.
      try {
        const target = new URL(item.url, window.location.origin);
        if (target.origin === window.location.origin || target.protocol === 'https:') {
          window.location.href = target.href;
          return;
        }
      } catch (e) { /* URL invalida: cae al editor */ }
    }

    window.location.href = `/Programar/?pid=${encodeURIComponent(item.id)}`;
  }

  async function handleDeleteItem(item) {
    if (!item) return;
    const confirmed = confirm(`¿Estás seguro de que deseas eliminar "${item.title}"?`);
    if (!confirmed) return;

    try {
      if (item.category === 'docs') {
        const stored = JSON.parse(localStorage.getItem('devcenter_generated_docs') || '[]');
        const updated = stored.filter(d => d.id !== item.id);
        localStorage.setItem('devcenter_generated_docs', JSON.stringify(updated));
      } else if (item.category === 'project') {
        const stored = JSON.parse(localStorage.getItem('userProjects') || '[]');
        const updated = stored.filter(p => (p.id || p.numeroProyecto) !== item.id);
        localStorage.setItem('userProjects', JSON.stringify(updated));

        // Delete from Firestore if available
        const uid = localStorage.getItem('devcenter_user_id');
        if (uid && window.__DEVCENTER_FIRESTORE) {
          try {
            const firestoreMod = await import('https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js');
            const { doc, setDoc } = firestoreMod;
            await setDoc(doc(window.__DEVCENTER_FIRESTORE, 'proyectos', uid), { proyectos: updated });
          } catch (e) {
            console.warn('No se pudo sincronizar borrado en Firestore:', e);
          }
        }
      } else if (item.category === 'published') {
        const stored = JSON.parse(localStorage.getItem('devcenter_published_apps') || '[]');
        const updated = stored.filter(p => p.id !== item.id);
        localStorage.setItem('devcenter_published_apps', JSON.stringify(updated));
      }

      // Remove from memory and re-render
      allItems = allItems.filter(i => i.id !== item.id);
      updateCounters();
      renderItems();
      closeModal();
    } catch (err) {
      console.error('Error al eliminar elemento:', err);
      alert('Hubo un error al eliminar el elemento.');
    }
  }

  // ==================== MODAL LOGIC ====================
  function openModal(item) {
    selectedItem = item;
    if (!itemDetailModal) return;

    modalTitle.textContent = item.title;
    modalTypeBadge.textContent = item.typeLabel;
    modalDate.textContent = formatDate(item.date);
    modalId.textContent = item.id;
    modalDescription.textContent = item.description || 'Sin descripción disponible.';

    modalIconWrapper.innerHTML = getCardIconSvg(item.type);

    if (item.category === 'docs') {
      modalActionOpenText.textContent = 'Abrir en Docs';
      modalActionDownload.style.display = 'inline-flex';
    } else {
      modalActionOpenText.textContent = item.category === 'published' ? 'Ver en Vivo' : 'Editar Código';
      modalActionDownload.style.display = 'none';
    }

    modalActionOpen.onclick = () => handleOpenItem(item);
    modalActionDownload.onclick = () => handleOpenItem(item);
    modalActionDelete.onclick = () => handleDeleteItem(item);

    itemDetailModal.style.display = 'flex';
  }

  function closeModal() {
    if (itemDetailModal) itemDetailModal.style.display = 'none';
    selectedItem = null;
  }

  // Storage listener for realtime sync across tabs
  window.addEventListener('storage', (e) => {
    if (e.key === 'userProjects' || e.key === 'devcenter_generated_docs' || e.key === 'devcenter_published_apps') {
      initData();
    }
  });

})();
