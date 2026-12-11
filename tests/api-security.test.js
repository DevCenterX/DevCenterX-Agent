import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateFirebaseRequest, buildProjectSlug, isAllowedOrigin, isOwnedProjectSlug, isValidGeminiModelUrl, validateDeploymentFiles } from '../lib/api-security.js';
import chatHandler from '../api/ChatGemini.js';
import geminiHandler from '../api/gemini.js';
import deployHandler from '../api/deploy.js';
import deleteProjectHandler from '../api/delete-project.js';

function createMockResponse() {
  return {
    statusCode: null,
    headers: {},
    body: null,
    ended: false,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

test('trusted origins are exact and preview-scoped', () => {
  assert.equal(isAllowedOrigin('https://devcenterx-agent.vercel.app'), true);
  assert.equal(isAllowedOrigin('https://devcenterx.vercel.app'), false);
  assert.equal(isAllowedOrigin('https://devcenterx-devcenterx.vercel.app'), false);
  assert.equal(isAllowedOrigin('https://devcenterx-git-main-devcenterx.vercel.app'), false);
  assert.equal(isAllowedOrigin('https://devcenterx.com'), true);
  assert.equal(isAllowedOrigin('https://devcenterx-agent-abc123-devcenterx.vercel.app'), true);
  assert.equal(isAllowedOrigin('https://devcenterx.vercel.app.attacker.example'), false);
  assert.equal(isAllowedOrigin('https://devcenterx-agent-abc123.vercel.app.attacker.example'), false);
  assert.equal(isAllowedOrigin('http://devcenterx.com'), false);
  assert.equal(isAllowedOrigin('http://localhost:5173', 'development'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:5173', 'development'), true);
  assert.equal(isAllowedOrigin('http://localhost:5173', 'production'), false);
});

test('deployment names are stable and scoped to one Firebase UID', () => {
  const slug = buildProjectSlug('firebase-user-123', 'My Example App');
  assert.match(slug, /^dcx-[a-f0-9]{16}-my-example-app$/);
  assert.equal(isOwnedProjectSlug('firebase-user-123', slug), true);
  assert.equal(isOwnedProjectSlug('different-user', slug), false);
  assert.equal(isOwnedProjectSlug('firebase-user-123', 'different-user-project'), false);
});

test('safe static assets are accepted', () => {
  const result = validateDeploymentFiles([
    { file: 'index.html', data: '<main>Hi</main>', encoding: 'utf-8' },
    { file: 'assets/app.css', data: 'main{display:block}', encoding: 'utf-8' },
    { file: 'script.js', data: 'console.log("ok")', encoding: 'utf-8' },
  ]);
  assert.equal(result.valid, true);
  assert.ok(result.totalBytes > 0);
});

test('deployment validation blocks traversal, hidden files and server configuration', () => {
  for (const file of ['../index.html', '/index.html', '.env', 'api/admin.js', 'vercel.json', 'package.json']) {
    assert.equal(validateDeploymentFiles([{ file, data: 'bad', encoding: 'utf-8' }]).valid, false, file);
  }
});

test('deployment validation rejects unsupported encodings and oversized assets', () => {
  assert.equal(validateDeploymentFiles([{ file: 'index.html', data: 'abc', encoding: 'binary' }]).valid, false);
  assert.equal(validateDeploymentFiles([{ file: 'index.html', data: 'a'.repeat(1600000), encoding: 'utf-8' }]).valid, false);
});

test('Gemini proxy accepts only the exact Google model endpoint', () => {
  assert.equal(isValidGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'), true);
  assert.equal(isValidGeminiModelUrl('https://generativelanguage.googleapis.com.evil.test/v1beta/models/gemini-3.8-flash:generateContent'), false);
  assert.equal(isValidGeminiModelUrl('https://evilgenerativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'), false);
  assert.equal(isValidGeminiModelUrl('http://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'), false);
  assert.equal(isValidGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent'), false);
});

test('private API authentication rejects requests without a Firebase bearer token', async () => {
  const result = await authenticateFirebaseRequest({ headers: {} });
  assert.equal(result.status, 401);
  assert.equal(result.user, null);
  assert.match(result.error, /sesión válida/i);
});


test('all private API handlers reject requests without a Firebase session', async () => {
  const handlers = [
    ['ChatGemini', chatHandler, 'POST'],
    ['Gemini generator', geminiHandler, 'POST'],
    ['Vercel deployment', deployHandler, 'POST'],
    ['Vercel deletion', deleteProjectHandler, 'DELETE'],
  ];

  for (const [name, handler, method] of handlers) {
    const response = createMockResponse();
    await handler({ method, headers: {}, body: {}, query: {} }, response);
    assert.equal(response.statusCode, 401, name);
    assert.match(response.body?.error || '', /sesión válida/i, name);
    assert.equal(response.headers['cache-control'], 'no-store', name);
  }
});

test('private API handlers reject untrusted browser origins before processing input', async () => {
  const response = createMockResponse();
  await deployHandler({
    method: 'POST',
    headers: { origin: 'https://devcenterx.vercel.app.attacker.example' },
    body: {},
  }, response);

  assert.equal(response.statusCode, 403);
  assert.match(response.body?.error || '', /origen no permitido/i);
});

test('private API preflight advertises only the methods required by that endpoint', async () => {
  const response = createMockResponse();
  await deleteProjectHandler({
    method: 'OPTIONS',
    headers: { origin: 'https://devcenterx-agent.vercel.app' },
  }, response);

  assert.equal(response.statusCode, 204);
  assert.equal(response.headers['access-control-allow-origin'], 'https://devcenterx-agent.vercel.app');
  assert.equal(response.headers['access-control-allow-methods'], 'DELETE, OPTIONS');
});
