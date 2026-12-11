(() => {
  const TOKEN_KEY = 'devcenter_firebase_id_token';
  const FIREBASE_CONFIG = Object.freeze({
    apiKey: 'AIzaSyCsgsrFZ_nTMrtK69f6815I0Hcc1kTASHY',
    authDomain: 'devcenter-agent-48c86.firebaseapp.com',
    projectId: 'devcenter-agent-48c86',
    storageBucket: 'devcenter-agent-48c86.firebasestorage.app',
    messagingSenderId: '911929994293',
    appId: '1:911929994293:web:1d08f68b4c507ee162557c',
  });

  let tokenPromise = null;

  async function getCurrentFirebaseUser() {
    const [appModule, authModule] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js'),
    ]);

    let app = window.__DCX_APP || window.__DEVCENTER_FIREBASE_APP;
    if (!app) {
      app = appModule.getApps().find((entry) => entry.options.projectId === FIREBASE_CONFIG.projectId)
        || appModule.initializeApp(FIREBASE_CONFIG);
    }

    window.__DCX_APP = app;
    const auth = authModule.getAuth(app);
    if (auth.currentUser) return auth.currentUser;

    return new Promise((resolve) => {
      let unsubscribe = () => {};
      let settled = false;
      const finish = (user) => {
        if (settled) return;
        settled = true;
        unsubscribe();
        resolve(user || null);
      };
      unsubscribe = authModule.onAuthStateChanged(auth, finish);
      window.setTimeout(() => finish(null), 8000);
    });
  }

  async function refreshIdToken() {
    const isLoggedIn = localStorage.getItem('devcenter_isLoggedIn') === 'true';
    const storedUid = localStorage.getItem('devcenter_user_id');
    if (!isLoggedIn || !storedUid) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw new Error('Inicia sesión nuevamente para continuar.');
    }

    const user = await getCurrentFirebaseUser();
    if (!user || user.uid !== storedUid) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw new Error('La sesión de Firebase no coincide con la cuenta activa. Inicia sesión nuevamente.');
    }

    const token = await user.getIdToken();
    if (!token) throw new Error('Firebase no pudo renovar la sesión.');
    sessionStorage.setItem(TOKEN_KEY, token);
    return token;
  }

  function getIdToken() {
    if (!tokenPromise) {
      tokenPromise = refreshIdToken().finally(() => {
        tokenPromise = null;
      });
    }
    return tokenPromise;
  }

  window.DCXAuth = Object.freeze({ getIdToken });
})();
