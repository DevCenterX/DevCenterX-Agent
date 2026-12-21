import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../scripts/byok-models.js', import.meta.url), 'utf8');

function loadByok(fetchImpl) {
  const store = new Map();
  const window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    location: { origin: 'https://devcenterx-agent.vercel.app' },
    fetch: fetchImpl,
  };
  vm.runInNewContext(source, { window, console });
  return { api: window.DCXModels, store };
}

function jsonResponse(status, body) {
  return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body) };
}

test('BYOK guarda la clave solo en localStorage y valida https', () => {
  const { api, store } = loadByok(async () => jsonResponse(200, {}));
  const cfg = api.saveConfig({ provider: 'groq', model: '', apiKey: 'gsk_test', baseUrl: '' });
  assert.equal(cfg.model, 'openai/gpt-oss-120b');
  assert.equal(api.isConfigured(), true);
  assert.ok(store.get('devcenterx_byok_v1').includes('gsk_test'));
  assert.throws(
    () => api.saveConfig({ provider: 'custom', model: 'm', apiKey: '', baseUrl: 'http://example.com/v1' }),
    /localhost/
  );
  assert.throws(() => api.saveConfig({ provider: 'gemini', model: 'x', apiKey: '', baseUrl: '' }), /clave/);
  api.clearConfig();
  assert.equal(api.getConfig(), null);
});

test('BYOK OpenAI-compatible llama directo al proveedor con la clave del usuario', async () => {
  let seen;
  const { api } = loadByok(async (url, options) => {
    seen = { url, options };
    return jsonResponse(200, { choices: [{ message: { content: '{"ok":true}' } }] });
  });
  api.saveConfig({ provider: 'openrouter', model: 'openrouter/free', apiKey: 'sk-or-test', baseUrl: '' });
  const text = await api.generateText({ prompt: 'hola', json: true, maxTokens: 100 });
  assert.equal(text, '{"ok":true}');
  assert.equal(seen.url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(seen.options.headers.Authorization, 'Bearer sk-or-test');
  const body = JSON.parse(seen.options.body);
  assert.equal(body.model, 'openrouter/free');
  assert.deepEqual(body.response_format, { type: 'json_object' });
});

test('BYOK Gemini usa x-goog-api-key y modelo editable', async () => {
  let seen;
  const { api } = loadByok(async (url, options) => {
    seen = { url, options };
    return jsonResponse(200, { candidates: [{ content: { parts: [{ text: 'listo' }] } }] });
  });
  api.saveConfig({ provider: 'gemini', model: 'gemini-3.8-flash', apiKey: 'AIza-test', baseUrl: '' });
  assert.equal(await api.generateText({ prompt: 'hola' }), 'listo');
  assert.match(seen.url, /models\/gemini-3\.8-flash:generateContent$/);
  assert.equal(seen.options.headers['x-goog-api-key'], 'AIza-test');
});

test('BYOK local Ollama no necesita clave y errores guían al usuario', async () => {
  const { api } = loadByok(async () => { throw new Error('network'); });
  api.saveConfig({ provider: 'ollama', model: 'llama3.1', apiKey: '', baseUrl: '' });
  assert.equal(api.isConfigured(), true);
  await assert.rejects(() => api.generateText({ prompt: 'hola' }), /Ollama o LM Studio/);
});

test('BYOK traduce 401/429 a mensajes claros en español', async () => {
  const { api } = loadByok(async () => jsonResponse(401, { error: { message: 'bad key' } }));
  api.saveConfig({ provider: 'groq', model: 'openai/gpt-oss-120b', apiKey: 'bad', baseUrl: '' });
  await assert.rejects(() => api.generateText({ prompt: 'hola' }), /clave de Groq no fue aceptada/);
});
