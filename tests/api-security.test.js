import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateFirebaseRequest, buildProjectSlug, isAllowedOrigin, isOwnedProjectSlug, isValidGeminiModelUrl, validateDeploymentFiles } from '../lib/api-security.js';

test('trusted origins are exact and preview-scoped', () => {
  assert.equal(isAllowedOrigin('https://devcenterx.vercel.app'), true);
  assert.equal(isAllowedOrigin('https://devcenterx.com'), true);
  assert.equal(isAllowedOrigin('https://devcenterx-agent-abc123-devcenterx.vercel.app'), true);
  assert.equal(isAllowedOrigin('https://devcenterx.vercel.app.attacker.example'), false);
  assert.equal(isAllowedOrigin('https://devcenterx-agent-abc123.vercel.app.attacker.example'), false);
  assert.equal(isAllowedOrigin('http://devcenterx.com'), false);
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
  assert.equal(isValidGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'), true);
  assert.equal(isValidGeminiModelUrl('https://generativelanguage.googleapis.com.evil.test/v1beta/models/gemini-2.5-flash:generateContent'), false);
  assert.equal(isValidGeminiModelUrl('https://evilgenerativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'), false);
  assert.equal(isValidGeminiModelUrl('http://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'), false);
  assert.equal(isValidGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent'), false);
});

test('private API authentication rejects requests without a Firebase bearer token', async () => {
  const result = await authenticateFirebaseRequest({ headers: {} });
  assert.equal(result.status, 401);
  assert.equal(result.user, null);
  assert.match(result.error, /sesión válida/i);
});
