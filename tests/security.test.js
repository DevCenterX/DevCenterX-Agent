import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isAllowedGeminiModelUrl,
  isSafeJsonSchema,
  sanitizeGeminiPayload,
  validateDeploymentContent,
} from '../lib/api-security.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('la vista previa de codigo generado va aislada sin same-origin', () => {
  for (const page of ['Programar/index.html', 'chat/index.html']) {
    const html = read(page);
    const iframe = html.match(/<iframe[^>]*id="previewFrame"[^>]*>/);
    assert.ok(iframe, page);
    assert.match(iframe[0], /sandbox="[^"]*allow-scripts/);
    assert.doesNotMatch(iframe[0], /allow-same-origin/);
  }
  const programar = read('Programar/script.js');
  assert.match(programar, /ev\.source!==pf\.contentWindow/);
});

test('archivos internos nunca se publican en la web', () => {
  const ignore = read('.vercelignore');
  for (const entry of ['todo.md', 'tests', '*.zip', 'chat/backup_prompts', 'firestore.rules']) {
    assert.ok(ignore.split('\n').includes(entry), entry);
  }
});

test('cabeceras de seguridad y CSP sin unsafe-eval', () => {
  const config = JSON.parse(read('vercel.json'));
  const global = config.headers.find((block) => block.source === '/(.*)');
  const headers = Object.fromEntries(global.headers.map((h) => [h.key, h.value]));
  assert.match(headers['Content-Security-Policy'], /object-src 'none'/);
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.doesNotMatch(headers['Content-Security-Policy'], /unsafe-eval/);
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.match(headers['Strict-Transport-Security'], /max-age=/);
  assert.match(headers['Permissions-Policy'], /camera=\(\)/);
});

test('CDN con version fija e integridad SRI', () => {
  for (const page of ['index.html', 'Apps/index.html', 'dashboard/index.html', 'docs/index.html', 'account/index.html']) {
    const html = read(page);
    assert.doesNotMatch(html, /@latest/, page);
    assert.doesNotMatch(html, /npm\/chart\.js"/, page);
    const cdnTags = (html.match(/<(?:script|link)\b[^>]*(?:cdnjs|jsdelivr|unpkg|gstatic)[^>]*>/g) || []).filter((tag) => !tag.includes('rel="preconnect"'));
    for (const tag of cdnTags) assert.match(tag, /integrity="sha384-/, page + ' ' + tag.slice(0, 80));
  }
});

test('paginas privadas exigen sesion real de Firebase', () => {
  for (const page of ['dashboard/index.html', 'Programar/index.html', 'chat/index.html', 'Apps/index.html',
    'Published-apps/index.html', 'Usage/index.html', 'Ajustes/index.html', 'account/index.html', 'docs/index.html']) {
    assert.match(read(page), /require-firebase-auth\.js/, page);
  }
});

test('reglas Firestore: solo lo propio y sin auto-asignarse plan', () => {
  const rules = read('firestore.rules');
  assert.match(rules, /allow get: if isOwner\(userId\)/);
  assert.match(rules, /allow list: if false/);
  assert.match(rules, /request\.resource\.data\.get\('plan'/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.doesNotMatch(rules, /allow read: if request\.auth != null/);
});

test('respaldo Gemini: solo modelos permitidos y payload de solo texto', () => {
  assert.equal(isAllowedGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'), true);
  assert.equal(isAllowedGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-pro:generateContent'), false);
  assert.equal(isAllowedGeminiModelUrl('https://generativelanguage.googleapis.com/v1beta/models/imagen-4:generateContent'), false);

  const safe = sanitizeGeminiPayload({
    contents: [{ role: 'user', parts: [{ text: 'hola' }] }],
    tools: [{ googleSearch: {} }],
    safetySettings: [{ category: 'x', threshold: 'BLOCK_NONE' }],
    generationConfig: { temperature: 99, maxOutputTokens: 999999 },
  });
  assert.deepEqual(Object.keys(safe).sort(), ['contents', 'generationConfig']);
  assert.equal(safe.generationConfig.temperature, 2);
  assert.equal(safe.generationConfig.maxOutputTokens, 32768);

  assert.equal(sanitizeGeminiPayload({
    contents: [{ parts: [{ fileData: { fileUri: 'https://evil.example/x' } }] }],
  }), null);
  assert.equal(sanitizeGeminiPayload({
    contents: [{ parts: [{ inlineData: { data: 'AAAA' } }] }],
  }), null);
});

test('esquema JSON seguro rechaza claves peligrosas y profundidad excesiva', () => {
  assert.equal(isSafeJsonSchema({ type: 'object', properties: { a: { type: 'string' } } }), true);
  assert.equal(isSafeJsonSchema(JSON.parse('{"__proto__":{"polluted":true}}')), false);
  let deep = { type: 'string' };
  for (let i = 0; i < 12; i++) deep = { type: 'object', properties: { a: deep } };
  assert.equal(isSafeJsonSchema(deep), false);
});

test('publicacion bloquea suplantacion con contrasena y mineros', () => {
  assert.equal(validateDeploymentContent([
    { file: 'index.html', data: '<h1>Mi tienda</h1><input type="password">', encoding: 'utf-8' },
  ]).valid, true);
  assert.equal(validateDeploymentContent([
    { file: 'index.html', data: '<h1>PayPal</h1><input type="password">', encoding: 'utf-8' },
  ]).valid, false);
  assert.equal(validateDeploymentContent([
    { file: 'app.js', data: 'var miner = new CoinHive.Anonymous("x"); miner.start();', encoding: 'utf-8' },
  ]).valid, false);
});
