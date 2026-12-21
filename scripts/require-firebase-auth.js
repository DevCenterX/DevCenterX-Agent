/* DevCenterX · Firebase session gate for private workspace routes.
   This checks the restored Firebase Auth session, never a localStorage flag. */
(() => {
  const config = Object.freeze({
    apiKey: 'AIzaSyCsgsrFZ_nTMrtK69f6815I0Hcc1kTASHY',
    authDomain: 'devcenter-agent-48c86.firebaseapp.com',
    projectId: 'devcenter-agent-48c86',
    storageBucket: 'devcenter-agent-48c86.firebasestorage.app',
    messagingSenderId: '911929994293',
    appId: '1:911929994293:web:1d08f68b4c507ee162557c',
  });

  const root = document.documentElement;
  const destination = window.location.pathname + window.location.search + window.location.hash;

  const redirectToLogin = () => {
    root.dataset.dcxAuthState = 'denied';
    try {
      localStorage.removeItem('devcenter_user_id');
      localStorage.removeItem('devcenter_isLoggedIn');
      sessionStorage.removeItem('devcenter_firebase_id_token');
    } catch {}
    const login = new URL('/login/', window.location.origin);
    login.searchParams.set('next', destination || '/dashboard/');
    window.location.replace(login.pathname + login.search);
    return null;
  };

  // Set the promise synchronously so page boot code can await it on DOMContentLoaded.
  window.DCX_REQUIRE_AUTH = (async () => {
    try {
      const [appModule, authModule] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js'),
      ]);

      let app = window.__DCX_APP || window.__DEVCENTER_FIREBASE_APP;
      if (!app) {
        app = appModule.getApps().find((entry) => entry.options.projectId === config.projectId)
          || appModule.initializeApp(config);
      }

      const auth = authModule.getAuth(app);
      // Sesión persistente en este dispositivo: no se cierra al volver.
      try { await authModule.setPersistence(auth, authModule.browserLocalPersistence); } catch {}
      window.__DCX_APP = app;
      window.__DEVCENTER_FIREBASE_APP = app;
      window.__DEVCENTER_AUTH = auth;

      const user = auth.currentUser || await new Promise((resolve, reject) => {
        let unsubscribe = () => {};
        let settled = false;
        const finish = (value) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeoutId);
          unsubscribe();
          resolve(value || null);
        };
        const timeoutId = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          unsubscribe();
          reject(new Error('Firebase no confirmó la sesión a tiempo.'));
        }, 15000);
        unsubscribe = authModule.onAuthStateChanged(auth, finish, (error) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeoutId);
          unsubscribe();
          reject(error);
        });
      });

      if (!user || !user.uid) return redirectToLogin();

      const idToken = await user.getIdToken();
      if (!idToken) return redirectToLogin();

      // Refresh UI hints only after Firebase has restored a genuine user session.
      localStorage.setItem('devcenter_user_id', user.uid);
      localStorage.setItem('devcenter_isLoggedIn', 'true');
      localStorage.setItem('devcenter_user_name', user.displayName || user.email?.split('@')[0] || 'Usuario');
      sessionStorage.setItem('devcenter_firebase_id_token', idToken);
      window.__DCX_AUTH_USER = user;

      root.dataset.dcxAuthState = 'authorized';
      window.dispatchEvent(new CustomEvent('dcx:auth-ready', { detail: { uid: user.uid } }));
      return user;
    } catch (error) {
      // Un fallo de red no es un cierre de sesión: no borrar la cuenta
      // ni expulsar. Se reintenta una vez y, si sigue, se avisa sin
      // destruir la sesión guardada.
      console.warn('[DevCenterX] Verificación de sesión interrumpida:', error);
      if (!window.__DCX_AUTH_RETRIED) {
        window.__DCX_AUTH_RETRIED = true;
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        window.location.reload();
        return null;
      }
      root.dataset.dcxAuthState = 'error';
      return null;
    }
  })();
})();
