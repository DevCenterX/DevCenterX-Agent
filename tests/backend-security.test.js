import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SESSION_SECRET = 'secreto-de-prueba-con-mas-de-32-caracteres-ok';

const {
  authenticateFirebaseRequest, checkRate, clearSessionCookieHeader,
  createSessionCookieValue, guardJsonBody, hasCsrfHeader, parseCookies,
  sessionCookieHeader, verifySessionCookieValue, SESSION_COOKIE,
} = await import('../lib/api-security.js');
const sessionHandler = (await import('../api/session.js')).default;
const healthHandler = (await import('../api/health.js')).default;

function mockResponse() {
  return {
    statusCode: null, headers: {}, body: null,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
}

test('cookie de sesión firmada: válida, alterada no, caducada no', () => {
  const now = Math.floor(Date.now() / 1000);
  const value = createSessionCookieValue('user-123', now);
  assert.ok(value);
  assert.equal(verifySessionCookieValue(value, now + 60).uid, 'user-123');
  const [payload] = value.split('.');
  assert.equal(verifySessionCookieValue(payload + '.firmafalsa', now), null);
  assert.equal(verifySessionCookieValue(value, now + 13 * 3600), null);
});

test('cookie con atributos máximos: __Host-, HttpOnly, Secure, SameSite=Strict', () => {
  const header = sessionCookieHeader('abc.def');
  assert.match(header, /^__Host-dcx_session=/);
  assert.match(header, /HttpOnly/);
  assert.match(header, /Secure/);
  assert.match(header, /SameSite=Strict/);
  assert.match(header, /Path=\//);
  assert.doesNotMatch(header, /Domain=/);
  assert.match(clearSessionCookieHeader(), /Max-Age=0/);
});

test('mutación con cookie sin cabecera CSRF se rechaza; con ella pasa', async () => {
  const value = createSessionCookieValue('user-123');
  const cookie = SESSION_COOKIE + '=' + value;
  const sinCsrf = await authenticateFirebaseRequest({
    method: 'POST', headers: { cookie },
  });
  assert.equal(sinCsrf.status, 403);
  const conCsrf = await authenticateFirebaseRequest({
    method: 'POST', headers: { cookie, 'x-dcx-request': '1' },
  });
  assert.equal(conCsrf.user.uid, 'user-123');
  assert.equal(hasCsrfHeader({ headers: { 'x-dcx-request': '1' } }), true);
  assert.equal(parseCookies({ headers: { cookie: 'a=1; b=dos' } }).b, 'dos');
});

test('guardJsonBody exige JSON y acota el tamaño', () => {
  assert.equal(guardJsonBody({ headers: { 'content-type': 'text/plain' } }, 1000).status, 415);
  assert.equal(guardJsonBody({
    headers: { 'content-type': 'application/json', 'content-length': '2000' },
  }, 1000).status, 413);
  assert.equal(guardJsonBody({
    headers: { 'content-type': 'application/json; charset=utf-8', 'content-length': '10' },
  }, 1000).ok, true);
});

test('checkRate informa límite, restante y reintento', () => {
  const key = 'test:' + Date.now();
  assert.equal(checkRate({}, key, 2, 60000).allowed, true);
  assert.equal(checkRate({}, key, 2, 60000).remaining, 0);
  const blocked = checkRate({}, key, 2, 60000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.resetSeconds >= 1);
});

test('POST /api/session sin sesión ni CSRF no crea cookie', async () => {
  const res = mockResponse();
  await sessionHandler({ method: 'POST', headers: {} }, res);
  assert.equal(res.statusCode, 403);
  assert.equal(res.headers['set-cookie'], undefined);
  assert.ok(res.headers['x-request-id']);
});

test('DELETE /api/session con CSRF borra la cookie', async () => {
  const res = mockResponse();
  await sessionHandler({
    method: 'DELETE', headers: { 'x-dcx-request': '1' },
  }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['set-cookie'], /Max-Age=0/);
});

test('GET /api/health responde sin filtrar secretos', async () => {
  const res = mockResponse();
  await healthHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(JSON.stringify(res.body).includes(process.env.SESSION_SECRET), false);
});
