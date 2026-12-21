/* Pantalla «Tu modelo de IA» en Ajustes. Requiere /scripts/byok-models.js */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('byokCard');
    if (!root || !window.DCXModels) return;

    var providerEl = document.getElementById('byokProvider');
    var modelEl = document.getElementById('byokModel');
    var baseUrlWrap = document.getElementById('byokBaseUrlWrap');
    var baseUrlEl = document.getElementById('byokBaseUrl');
    var keyWrap = document.getElementById('byokKeyWrap');
    var keyEl = document.getElementById('byokKey');
    var noteEl = document.getElementById('byokNote');
    var keyLink = document.getElementById('byokKeyLink');
    var statusEl = document.getElementById('byokStatus');
    var saveBtn = document.getElementById('byokSave');
    var testBtn = document.getElementById('byokTest');
    var clearBtn = document.getElementById('byokClear');
    var toggleKeyBtn = document.getElementById('byokToggleKey');

    Object.keys(window.DCXModels.PROVIDERS).forEach(function (id) {
      var option = document.createElement('option');
      option.value = id;
      option.textContent = window.DCXModels.PROVIDERS[id].label;
      providerEl.appendChild(option);
    });

    function setStatus(text, kind) {
      statusEl.textContent = text || '';
      statusEl.dataset.kind = kind || '';
    }

    function applyPreset(keepValues) {
      var preset = window.DCXModels.PROVIDERS[providerEl.value];
      if (!preset) return;
      if (!keepValues) {
        modelEl.value = preset.defaultModel || '';
        baseUrlEl.value = preset.baseUrl || '';
        keyEl.value = '';
      }
      modelEl.placeholder = preset.defaultModel || 'Nombre exacto del modelo';
      baseUrlEl.placeholder = preset.baseUrl || 'https://tu-endpoint.example/v1';
      baseUrlWrap.hidden = !(providerEl.value === 'custom' || providerEl.value === 'ollama' || providerEl.value === 'lmstudio');
      keyWrap.hidden = !preset.needsKey && providerEl.value !== 'custom';
      noteEl.textContent = preset.note;
      if (preset.keyUrl) {
        keyLink.href = preset.keyUrl;
        keyLink.hidden = false;
        keyLink.textContent = preset.needsKey ? 'Conseguir mi clave gratis ↗' : 'Descargar ↗';
      } else {
        keyLink.hidden = true;
      }
    }

    function loadSaved() {
      var cfg = window.DCXModels.getConfig();
      if (cfg) {
        providerEl.value = cfg.provider;
        applyPreset(true);
        modelEl.value = cfg.model;
        baseUrlEl.value = cfg.baseUrl;
        keyEl.value = cfg.apiKey || '';
        setStatus('Activo: ' + cfg.label + ' · ' + cfg.model + '. Tu clave se guarda solo en este navegador.', 'ok');
      } else {
        providerEl.value = 'gemini';
        applyPreset(false);
        setStatus('Sin modelo propio todavía. Elige uno, pega tu clave y prueba la conexión.', '');
      }
    }

    function readForm() {
      return {
        provider: providerEl.value,
        model: modelEl.value,
        baseUrl: baseUrlEl.value,
        apiKey: keyEl.value
      };
    }

    providerEl.addEventListener('change', function () {
      applyPreset(false);
      setStatus('', '');
    });

    toggleKeyBtn.addEventListener('click', function () {
      var show = keyEl.type === 'password';
      keyEl.type = show ? 'text' : 'password';
      toggleKeyBtn.textContent = show ? 'Ocultar' : 'Mostrar';
    });

    saveBtn.addEventListener('click', function () {
      try {
        var cfg = window.DCXModels.saveConfig(readForm());
        setStatus('Guardado: ' + cfg.label + ' · ' + cfg.model + '. Ya se usa en Chat y Programar.', 'ok');
      } catch (e) {
        setStatus(e.message, 'error');
      }
    });

    testBtn.addEventListener('click', async function () {
      testBtn.disabled = true;
      setStatus('Probando conexión con tu modelo…', '');
      try {
        var cfg = window.DCXModels.saveConfig(readForm());
        var result = await window.DCXModels.testConnection(cfg);
        setStatus('Conexión correcta: ' + result.provider + ' · ' + result.model + ' respondió «' + result.reply + '».', 'ok');
      } catch (e) {
        setStatus(e.message, 'error');
      } finally {
        testBtn.disabled = false;
      }
    });

    clearBtn.addEventListener('click', function () {
      window.DCXModels.clearConfig();
      keyEl.value = '';
      setStatus('Clave borrada de este navegador.', 'ok');
    });

    loadSaved();
  });
})();
