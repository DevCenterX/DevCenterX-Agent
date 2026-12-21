/*
 * DevCenterX · Tu modelo (BYOK)
 * La clave del usuario vive solo en su navegador (localStorage) y las
 * peticiones van directo de su navegador al proveedor que eligió.
 * DevCenterX no recibe, no guarda y no cobra por esa clave.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'devcenterx_byok_v1';

  var PROVIDERS = {
    gemini: {
      label: 'Google Gemini',
      kind: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      defaultModel: 'gemini-3.8-flash',
      needsKey: true,
      keyUrl: 'https://aistudio.google.com/apikey',
      note: 'Clave gratuita de Google AI Studio, sin tarjeta. Es la opción recomendada para empezar.'
    },
    openrouter: {
      label: 'OpenRouter (modelos :free)',
      kind: 'openai',
      baseUrl: 'https://openrouter.ai/api/v1',
      defaultModel: 'openrouter/free',
      needsKey: true,
      keyUrl: 'https://openrouter.ai/keys',
      note: 'Una clave, muchos modelos. Usa modelos terminados en :free para no pagar; el catálogo gratuito cambia.'
    },
    groq: {
      label: 'Groq',
      kind: 'openai',
      baseUrl: 'https://api.groq.com/openai/v1',
      defaultModel: 'openai/gpt-oss-120b',
      needsKey: true,
      keyUrl: 'https://console.groq.com/keys',
      note: 'Plan gratuito sin tarjeta, muy rápido. Los límites por modelo los pone Groq.'
    },
    mistral: {
      label: 'Mistral AI',
      kind: 'openai',
      baseUrl: 'https://api.mistral.ai/v1',
      defaultModel: 'mistral-small-latest',
      needsKey: true,
      keyUrl: 'https://console.mistral.ai/api-keys',
      note: 'Usa tu clave de Mistral; revisa en su consola si tu cuenta tiene nivel gratuito.'
    },
    cerebras: {
      label: 'Cerebras',
      kind: 'openai',
      baseUrl: 'https://api.cerebras.ai/v1',
      defaultModel: 'llama-3.3-70b',
      needsKey: true,
      keyUrl: 'https://cloud.cerebras.ai/',
      note: 'Inferencia muy rápida con tu clave. Su nivel de prueba puede pedir método de pago.'
    },
    openai: {
      label: 'OpenAI',
      kind: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-4o-mini',
      needsKey: true,
      keyUrl: 'https://platform.openai.com/api-keys',
      note: 'Sin nivel gratuito de API: se consume el saldo de tu cuenta de OpenAI.'
    },
    anthropic: {
      label: 'Anthropic Claude',
      kind: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: 'claude-sonnet-4-5',
      needsKey: true,
      keyUrl: 'https://console.anthropic.com/settings/keys',
      note: 'Sin nivel gratuito de API: se consume el saldo de tu cuenta de Anthropic.'
    },
    ollama: {
      label: 'Ollama (en tu computadora)',
      kind: 'openai',
      baseUrl: 'http://localhost:11434/v1',
      defaultModel: 'llama3.1',
      needsKey: false,
      keyUrl: 'https://ollama.com/download',
      note: 'Gratis y privado: el modelo corre en tu equipo. Necesitas Ollama abierto y el modelo descargado.'
    },
    lmstudio: {
      label: 'LM Studio (en tu computadora)',
      kind: 'openai',
      baseUrl: 'http://localhost:1234/v1',
      defaultModel: '',
      needsKey: false,
      keyUrl: 'https://lmstudio.ai/download',
      note: 'Gratis y privado: inicia el servidor local de LM Studio y escribe el modelo cargado.'
    },
    custom: {
      label: 'Personalizado (compatible con OpenAI)',
      kind: 'openai',
      baseUrl: '',
      defaultModel: '',
      needsKey: false,
      keyUrl: '',
      note: 'Cualquier endpoint /chat/completions compatible con OpenAI. Debe permitir CORS desde el navegador.'
    }
  };

  function clean(value, max) {
    return typeof value === 'string' ? value.trim().slice(0, max || 512) : '';
  }

  function normalizeBaseUrl(value) {
    return clean(value, 300).replace(/\/+$/, '');
  }

  function readRaw() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function migrateLegacyChatKey() {
    // El chat guardaba claves de Gemini en devCenter_aiConfigs. Si el usuario
    // ya puso una ahí, se reutiliza sin pedirla otra vez.
    try {
      var legacy = JSON.parse(global.localStorage.getItem('devCenter_aiConfigs') || '[]');
      if (!Array.isArray(legacy)) return null;
      for (var i = 0; i < legacy.length; i++) {
        var key = clean(legacy[i] && legacy[i].apiKey, 512);
        if (key && key.indexOf('*') === -1) {
          return { provider: 'gemini', model: PROVIDERS.gemini.defaultModel, apiKey: key, baseUrl: '' };
        }
      }
    } catch (e) { /* sin migración */ }
    return null;
  }

  function getConfig() {
    var saved = readRaw() || migrateLegacyChatKey();
    if (!saved || !PROVIDERS[saved.provider]) return null;
    var preset = PROVIDERS[saved.provider];
    return {
      provider: saved.provider,
      label: preset.label,
      kind: preset.kind,
      model: clean(saved.model, 200) || preset.defaultModel,
      apiKey: clean(saved.apiKey, 512),
      baseUrl: normalizeBaseUrl(saved.baseUrl) || preset.baseUrl,
      needsKey: preset.needsKey
    };
  }

  function isConfigured(config) {
    var cfg = config || getConfig();
    if (!cfg || !cfg.model || !cfg.baseUrl) return false;
    if (cfg.needsKey && !cfg.apiKey) return false;
    return true;
  }

  function saveConfig(input) {
    var provider = PROVIDERS[input && input.provider] ? input.provider : 'gemini';
    var preset = PROVIDERS[provider];
    var config = {
      provider: provider,
      model: clean(input.model, 200) || preset.defaultModel,
      apiKey: clean(input.apiKey, 512),
      baseUrl: normalizeBaseUrl(input.baseUrl)
    };
    if (!config.model) throw new Error('Escribe el nombre del modelo.');
    if (provider === 'custom' && !config.baseUrl) throw new Error('Escribe la URL base de tu endpoint.');
    if (config.baseUrl && !/^https?:\/\//i.test(config.baseUrl)) {
      throw new Error('La URL base debe empezar con https:// (o http:// solo para tu computadora).');
    }
    if (/^http:\/\//i.test(config.baseUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(config.baseUrl)) {
      throw new Error('Por seguridad, http:// solo se permite en localhost. Usa https:// para servicios en línea.');
    }
    if (preset.needsKey && !config.apiKey) throw new Error('Pega tu clave de ' + preset.label + '.');
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return getConfig();
  }

  function clearConfig() {
    try { global.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* noop */ }
  }

  function providerError(status, detail, cfg) {
    var name = cfg ? cfg.label : 'El proveedor';
    if (status === 400) return new Error(name + ' rechazó la petición. Revisa el modelo «' + (cfg && cfg.model) + '»' + (detail ? ': ' + detail : '.'));
    if (status === 401 || status === 403) return new Error('Tu clave de ' + name + ' no fue aceptada. Revísala en Ajustes → Tu modelo de IA.');
    if (status === 404) return new Error('El modelo «' + (cfg && cfg.model) + '» no existe en ' + name + '. Escribe un modelo válido en Ajustes.');
    if (status === 429) return new Error(name + ' alcanzó su límite temporal con tu clave. Espera un momento o cambia de modelo en Ajustes.');
    if (status >= 500) return new Error(name + ' tuvo un error temporal (' + status + '). Inténtalo de nuevo.');
    return new Error(name + ' respondió con error ' + status + (detail ? ': ' + detail : '.'));
  }

  function extractDetail(data) {
    if (!data || typeof data !== 'object') return '';
    var msg = (data.error && (data.error.message || data.error)) || data.message || '';
    return typeof msg === 'string' ? msg.slice(0, 240) : '';
  }

  async function fetchJson(url, options, cfg) {
    var response;
    try {
      response = await global.fetch(url, options);
    } catch (e) {
      var local = /localhost|127\.0\.0\.1/.test(url);
      throw new Error(local
        ? 'No se pudo conectar con tu modelo local. Abre Ollama o LM Studio, carga el modelo y vuelve a intentarlo.'
        : 'No se pudo conectar con ' + cfg.label + '. Revisa tu internet; si es un endpoint personalizado, debe permitir CORS.');
    }
    var text = await response.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!response.ok) throw providerError(response.status, extractDetail(data), cfg);
    if (!data) throw new Error(cfg.label + ' devolvió una respuesta no válida.');
    return data;
  }

  function toMessages(input) {
    var messages = [];
    if (input.system) messages.push({ role: 'system', content: String(input.system) });
    (input.messages || []).forEach(function (m) {
      if (!m || typeof m.content !== 'string' || !m.content) return;
      messages.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content });
    });
    if (input.prompt) messages.push({ role: 'user', content: String(input.prompt) });
    return messages;
  }

  async function generateOpenAi(cfg, input) {
    var messages = toMessages(input);
    var body = {
      model: cfg.model,
      messages: messages,
      temperature: typeof input.temperature === 'number' ? input.temperature : 0.7
    };
    if (input.maxTokens) body.max_tokens = Math.min(Math.max(1, input.maxTokens), 128000);
    if (input.json) body.response_format = { type: 'json_object' };

    var headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) headers.Authorization = 'Bearer ' + cfg.apiKey;
    if (cfg.provider === 'openrouter') {
      headers['HTTP-Referer'] = global.location.origin;
      headers['X-Title'] = 'DevCenterX';
    }

    var url = cfg.baseUrl + '/chat/completions';
    var data;
    try {
      data = await fetchJson(url, { method: 'POST', headers: headers, body: JSON.stringify(body) }, cfg);
    } catch (e) {
      // Algunos modelos gratuitos no aceptan response_format: se reintenta sin él.
      if (!input.json || !/rechazó la petición/.test(e.message)) throw e;
      delete body.response_format;
      data = await fetchJson(url, { method: 'POST', headers: headers, body: JSON.stringify(body) }, cfg);
    }
    var choice = data.choices && data.choices[0];
    var content = choice && choice.message && choice.message.content;
    if (Array.isArray(content)) {
      content = content.map(function (part) { return (part && part.text) || ''; }).join('');
    }
    if (!content) throw new Error(cfg.label + ' no devolvió contenido. Prueba con otro modelo.');
    return content;
  }

  async function generateGemini(cfg, input) {
    var contents = [];
    (input.messages || []).forEach(function (m) {
      if (!m || typeof m.content !== 'string' || !m.content) return;
      contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] });
    });
    if (input.prompt) contents.push({ role: 'user', parts: [{ text: String(input.prompt) }] });
    if (!contents.length) contents.push({ role: 'user', parts: [{ text: 'Hola' }] });

    var body = { contents: contents };
    if (input.system) body.systemInstruction = { parts: [{ text: String(input.system) }] };
    body.generationConfig = {
      temperature: typeof input.temperature === 'number' ? input.temperature : 0.7
    };
    if (input.maxTokens) body.generationConfig.maxOutputTokens = Math.min(Math.max(1, input.maxTokens), 128000);
    if (input.json) body.generationConfig.responseMimeType = 'application/json';

    var data = await fetchJson(
      cfg.baseUrl + '/models/' + encodeURIComponent(cfg.model) + ':generateContent',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
        body: JSON.stringify(body)
      },
      cfg
    );
    var parts = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    var text = Array.isArray(parts) ? parts.map(function (p) { return p.text || ''; }).join('') : '';
    if (!text) throw new Error('Gemini no devolvió contenido. Prueba con otro modelo.');
    return text;
  }

  async function generateAnthropic(cfg, input) {
    var messages = [];
    (input.messages || []).forEach(function (m) {
      if (!m || typeof m.content !== 'string' || !m.content) return;
      messages.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content });
    });
    if (input.prompt) messages.push({ role: 'user', content: String(input.prompt) });
    if (!messages.length) messages.push({ role: 'user', content: 'Hola' });

    var body = {
      model: cfg.model,
      max_tokens: Math.min(Math.max(1, input.maxTokens || 4096), 64000),
      messages: messages
    };
    if (input.system) body.system = String(input.system);
    if (typeof input.temperature === 'number') body.temperature = input.temperature;

    var data = await fetchJson(cfg.baseUrl + '/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify(body)
    }, cfg);
    var text = Array.isArray(data.content)
      ? data.content.map(function (p) { return p.text || ''; }).join('')
      : '';
    if (!text) throw new Error('Claude no devolvió contenido. Prueba con otro modelo.');
    return text;
  }

  async function generateText(input) {
    var cfg = (input && input.config) || getConfig();
    if (!isConfigured(cfg)) {
      throw new Error('Configura tu modelo en Ajustes → Tu modelo de IA. Puedes usar una clave gratuita de Gemini, Groq u OpenRouter, o un modelo local con Ollama.');
    }
    var opts = input || {};
    if (cfg.kind === 'gemini') return generateGemini(cfg, opts);
    if (cfg.kind === 'anthropic') return generateAnthropic(cfg, opts);
    return generateOpenAi(cfg, opts);
  }

  async function testConnection(config) {
    var cfg = config || getConfig();
    var reply = await generateText({
      config: cfg,
      prompt: 'Responde solo con la palabra: listo',
      maxTokens: 16,
      temperature: 0
    });
    return { ok: true, provider: cfg.label, model: cfg.model, reply: String(reply).trim().slice(0, 80) };
  }

  global.DCXModels = {
    PROVIDERS: PROVIDERS,
    STORAGE_KEY: STORAGE_KEY,
    getConfig: getConfig,
    isConfigured: isConfigured,
    saveConfig: saveConfig,
    clearConfig: clearConfig,
    generateText: generateText,
    testConnection: testConnection
  };
})(window);
