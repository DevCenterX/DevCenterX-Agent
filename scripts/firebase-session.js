(() => {
  const TOKEN_KEY = 'devcenter_firebase_id_token';

  function readClaims(token) {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }

  function getIdToken() {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const claims = readClaims(token);
    const now = Math.floor(Date.now() / 1000);

    if (!token || !claims || !Number.isFinite(claims.exp) || claims.exp <= now + 30) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw new Error('Tu sesión segura caducó. Inicia sesión nuevamente.');
    }

    return token;
  }

  window.DCXAuth = Object.freeze({ getIdToken });
})();
