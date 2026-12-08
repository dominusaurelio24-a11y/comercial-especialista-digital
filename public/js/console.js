/**
 * console.js — Prospection console frontend for the Comercial V1 (DOM-15)
 *
 * Renders the 11 steps, the CRM (prospect cards), the metrics panel,
 * the pending follow-ups, the operator-approval queue, the
 * do-not-contact list and the learning-by-niche table — from the
 * seed demo data (demo-data.js) and the engine (prospeccion.js).
 *
 * This is NOT a visitor chat: it is the operator's console for
 * OUTBOUND prospection. The WhatsApp channel shown here is the
 * SIMULATED demo channel (labelled «demo» everywhere).
 *
 * Rendering helpers (renderSteps, renderMetrics, renderProspectCard,
 * renderFollowups, renderLearning) are pure string builders so they
 * can be tested without a DOM; initConsole() wires them to the page
 * when a document exists. No ES module syntax — classic script for
 * GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(
      require('./prospeccion.js'),
      require('./demo-data.js'),
      require('./i18n.js')
    );
  } else {
    root.ComercialConsole = factory(
      root.ComercialProspeccion,
      root.ComercialDemoData,
      root.ComercialI18n
    );
  }
}(typeof self !== 'undefined' ? self : this, function (prospeccion, demoData, i18n) {

  'use strict';

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function label(obj, lang) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.en || '';
  }

  function stageLabel(stageId, lang) {
    var stages = prospeccion.PIPELINE_STAGES;
    for (var i = 0; i < stages.length; i++) {
      if (stages[i].id === stageId) return label(stages[i].label, lang);
    }
    return stageId;
  }

  function classificationLabel(stateId, lang) {
    var states = prospeccion.CLASSIFICATION_STATES;
    for (var i = 0; i < states.length; i++) {
      if (states[i].id === stateId) return label(states[i].label, lang);
    }
    return stateId;
  }

  // ── The 11 steps ─────────────────────────────────────────────

  function renderSteps(data, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var counts = {};
    (data.prospects || []).forEach(function (p) {
      counts[p.pipeline] = (counts[p.pipeline] || 0) + 1;
    });
    var html = '<ol class="steps">';
    prospeccion.FLOW_STEPS.forEach(function (step, i) {
      html += '<li class="step"><span class="step-num">' + (i + 1) + '</span> ' +
        '<strong>' + escapeHtml(label(step.label, l)) + '</strong></li>';
    });
    html += '</ol>';
    return html;
  }

  // ── Metrics ──────────────────────────────────────────────────

  var METRIC_KEYS = [
    ['descubiertos', 'metrics.discovered'],
    ['calificados', 'metrics.qualified'],
    ['contactos', 'metrics.contacts'],
    ['respuestas', 'metrics.replies'],
    ['interesados', 'metrics.interested'],
    ['demos', 'metrics.demos'],
    ['propuestas', 'metrics.proposals'],
    ['ventas', 'metrics.sales'],
    ['ingresos', 'metrics.revenue'],
    ['ticketPromedio', 'metrics.avgTicket'],
    ['tasaRespuesta', 'metrics.replyRate'],
    ['tasaDemo', 'metrics.demoRate'],
    ['tasaCierre', 'metrics.closeRate'],
    ['tiempoMedioCierreDias', 'metrics.avgCloseDays'],
  ];

  function renderMetrics(metrics, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var html = '<dl class="metrics">';
    METRIC_KEYS.forEach(function (pair) {
      var value = metrics[pair[0]];
      var shown = (value === null || typeof value === 'undefined') ? '—' : value;
      html += '<div class="metric"><dt>' + escapeHtml(i18n.translate(pair[1], l)) +
        '</dt><dd>' + escapeHtml(shown) + '</dd></div>';
    });
    html += '</dl>';
    return html;
  }

  // ── CRM ──────────────────────────────────────────────────────

  function renderProspectCard(p, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var score = (typeof p.score === 'number')
      ? p.score + ' (' + (p.priority || '') + ')'
      : '—';
    var offer = p.selectedOffer
      ? escapeHtml(label(p.selectedOffer.serviceName, l)) : '—';
    var micro = p.microResult
      ? escapeHtml(label(p.microResult.estimateLabel, l)) + ': ' +
        p.microResult.missedPerMonth + ' / US$' + p.microResult.monthlyLossUSD
      : '—';
    var next = p.nextAction
      ? escapeHtml(p.nextAction) + (p.nextActionDate ? ' · ' + escapeHtml(p.nextActionDate.slice(0, 10)) : '')
      : '—';
    var sales = 'US$' + (p.sales.won || 0) + ' / ' + 'US$' + (p.sales.expected || 0);
    var flags = [];
    if (p.paused) flags.push(l === 'es' ? 'Pausado' : 'Paused');
    if (p.control === 'human') flags.push(l === 'es' ? 'Control humano' : 'Human control');
    if (p.contactMessage && !p.contactApproved) flags.push(l === 'es' ? 'Esperando aprobación' : 'Awaiting approval');
    return '<article class="prospect" data-id="' + escapeHtml(p.id) + '">' +
      '<h3>' + escapeHtml(p.business) + ' <span class="demo-tag">demo</span></h3>' +
      '<p class="prospect-meta">' + escapeHtml(p.niche) + ' · ' + escapeHtml(p.city) + ', ' +
      escapeHtml(p.country) + ' · ' + escapeHtml(l === 'es' ? 'fuente' : 'source') + ': ' +
      escapeHtml(p.source) + ' · ' + escapeHtml(l === 'es' ? 'descubierto' : 'discovered') + ' ' +
      escapeHtml((p.discoveredAt || '').slice(0, 10)) + '</p>' +
      '<dl class="prospect-fields">' +
      '<div><dt>ID</dt><dd>' + escapeHtml(p.id) + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Contacto' : 'Contact') + '</dt><dd>' + escapeHtml(p.contact || '—') + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Teléfono' : 'Phone') + '</dt><dd>' + escapeHtml(p.phone || '—') + '</dd></div>' +
      '<div><dt>WhatsApp (demo)</dt><dd>' + escapeHtml(p.whatsapp || '—') + '</dd></div>' +
      '<div><dt>Web</dt><dd>' + escapeHtml(p.web || '—') + '</dd></div>' +
      '<div><dt>Maps</dt><dd>' + escapeHtml(p.maps || '—') + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Pipeline' : 'Pipeline') + '</dt><dd>' + escapeHtml(stageLabel(p.pipeline, l)) + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Clasificación' : 'Classification') + '</dt><dd>' + escapeHtml(classificationLabel(p.classification, l)) + '</dd></div>' +
      '<div><dt>Score</dt><dd>' + escapeHtml(score) + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Oferta' : 'Offer') + '</dt><dd>' + offer + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Microresultado' : 'Micro-result') + '</dt><dd>' + micro + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Próxima acción' : 'Next action') + '</dt><dd>' + next + '</dd></div>' +
      '<div><dt>' + escapeHtml(l === 'es' ? 'Ventas (ganado / esperado)' : 'Sales (won / expected)') + '</dt><dd>' + sales + '</dd></div>' +
      (p.lossReason ? '<div><dt>' + escapeHtml(l === 'es' ? 'Motivo de pérdida' : 'Loss reason') + '</dt><dd>' + escapeHtml(p.lossReason) + '</dd></div>' : '') +
      (p.objections && p.objections.length ? '<div><dt>' + escapeHtml(l === 'es' ? 'Objeciones' : 'Objections') + '</dt><dd>' + escapeHtml(p.objections.map(function (o) { return o.text; }).join('; ')) + '</dd></div>' : '') +
      '</dl>' +
      (flags.length ? '<p class="prospect-flags">' + flags.map(escapeHtml).join(' · ') + '</p>' : '') +
      '<details><summary>' + escapeHtml(l === 'es' ? 'Historial' : 'History') + ' (' + (p.history || []).length + ')</summary><ul>' +
      (p.history || []).map(function (h) {
        return '<li>' + escapeHtml(h.at.slice(0, 10)) + ' — ' + escapeHtml(h.event) + ': ' + escapeHtml(h.detail) + '</li>';
      }).join('') + '</ul></details>' +
      '</article>';
  }

  function renderCrm(data, lang) {
    var list = data.prospects || [];
    if (!list.length) return '<p>No prospects yet.</p>';
    return list.map(function (p) { return renderProspectCard(p, lang); }).join('\n');
  }

  // ── Follow-ups / approval / do-not-contact / learning ────────

  function formatDate(value) {
    if (!value) return '';
    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return String(value).slice(0, 10);
    return d.toISOString().slice(0, 10);
  }

  function renderFollowups(data, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var list = demoData.pendingFollowups(data);
    if (!list.length) return '<p>—</p>';
    return '<ul class="followups">' + list.map(function (f) {
      return '<li><strong>' + escapeHtml(f.prospectId) + '</strong> — #' + f.attempt +
        ' (' + escapeHtml(f.angle) + ') · ' + escapeHtml(formatDate(f.dueDate)) +
        '<br>' + escapeHtml(f.message) + '</li>';
    }).join('') + '</ul>';
  }

  function renderApprovalQueue(data, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var list = demoData.awaitingApproval(data);
    if (!list.length) return '<p>—</p>';
    return '<ul class="approval">' + list.map(function (p) {
      return '<li><strong>' + escapeHtml(p.business) + '</strong><br>' +
        escapeHtml(p.contactMessage ? p.contactMessage.text : '') +
        '<br><button data-approve="' + escapeHtml(p.id) + '">' +
        escapeHtml(i18n.translate('console.approve', l)) + '</button></li>';
    }).join('') + '</ul>';
  }

  function renderDoNotContact(data, lang) {
    var entries = (data.doNotContact && data.doNotContact.entries) || [];
    if (!entries.length) return '<p>—</p>';
    return '<ul>' + entries.map(function (e) {
      return '<li>' + escapeHtml(e.business || e.nameCity || e.phone || e.web || '') +
        (e.reason ? ' — ' + escapeHtml(e.reason) : '') + '</li>';
    }).join('') + '</ul>';
  }

  function renderLearning(data, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var patterns = data.patterns || [];
    if (!patterns.length) return '<p>—</p>';
    return '<table class="learning"><thead><tr><th>' +
      escapeHtml(l === 'es' ? 'Nicho' : 'Niche') + '</th><th>' +
      escapeHtml(l === 'es' ? 'Prospectos' : 'Prospects') + '</th><th>' +
      escapeHtml(l === 'es' ? 'Tasa respuesta %' : 'Reply rate %') + '</th><th>' +
      escapeHtml(l === 'es' ? 'Tasa interés %' : 'Interest rate %') + '</th><th>' +
      escapeHtml(l === 'es' ? 'Score prom.' : 'Avg. score') + '</th><th>' +
      escapeHtml(l === 'es' ? 'Oferta más elegida' : 'Most-selected offer') + '</th></tr></thead><tbody>' +
      patterns.map(function (row) {
        return '<tr><td>' + escapeHtml(row.niche) + '</td><td>' + row.total +
          '</td><td>' + row.tasaRespuesta + '</td><td>' + row.tasaInteres +
          '</td><td>' + (row.scorePromedio === null ? '—' : row.scorePromedio) +
          '</td><td>' + escapeHtml(row.ofertaMasElegida || '—') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  // ── Live AI contact draft (POST /api/contacto) ───────────────
  // DOM-15-ARREGLO, fallo 1: ningún JS del frente leía
  // window.BACKEND_URL (no había ningún fetch() en public/js/) —
  // la consola componía cada borrador localmente con
  // prospeccion.js y la IA en vivo solo existía en el servidor.
  // composeContactLive pide al backend que refine el borrador con
  // Gemini (via:'gemini') y cae en silencio al borrador local por
  // reglas cuando el backend responde 503/502, expira o no
  // responde — la demo nunca se rompe y el flujo «Esperando
  // aprobación del operador» no cambia: el borrador sigue sin
  // aprobar hasta que el operador lo aprueba.

  var CONTACT_TIMEOUT_MS = 60000;

  function backendUrl(root) {
    var w = root || (typeof window !== 'undefined' ? window : null);
    if (!w) return '';
    if (typeof w.BACKEND_URL === 'string' && w.BACKEND_URL) {
      return w.BACKEND_URL.replace(/\/$/, '');
    }
    if (typeof w.COMERCIAL_BACKEND_URL === 'string' && w.COMERCIAL_BACKEND_URL) {
      return w.COMERCIAL_BACKEND_URL.replace(/\/$/, '');
    }
    return '';
  }

  function defaultFetch(root) {
    if (root && typeof root.fetch === 'function') return root.fetch;
    if (typeof fetch === 'function') return fetch;
    return null;
  }

  // deps (opcionales, sobre todo para tests): { fetchFn, backendUrl, timeoutMs, root }.
  // Resuelve { ok, message, via, live }:
  // - live:true, via:'gemini' — el backend refinó el borrador.
  // - live:false, via:'rules' — respaldo silencioso al borrador local.
  function composeContactLive(prospect, lang, deps) {
    var d = deps || {};
    var l = lang === 'es' ? 'es' : 'en';
    var local = prospeccion.composeContact(prospect, l);
    if (!local.ok) return Promise.resolve({ ok: false, error: local.error });
    var url = (typeof d.backendUrl === 'string') ? d.backendUrl : backendUrl(d.root);
    var fetchFn = d.fetchFn || defaultFetch(d.root);
    if (!url || !fetchFn) {
      return Promise.resolve({ ok: true, message: local.message, via: 'rules', live: false });
    }
    var timeoutMs = (typeof d.timeoutMs === 'number') ? d.timeoutMs : CONTACT_TIMEOUT_MS;
    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = null;
    if (controller) {
      timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    }
    var options = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prospect: prospect, lang: l }),
    };
    if (controller) options.signal = controller.signal;
    return fetchFn(url + '/api/contacto', options).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) return { ok: true, message: local.message, via: 'rules', live: false };
      return res.json().then(function (data) {
        if (!data || typeof data.text !== 'string' || !data.text) {
          return { ok: true, message: local.message, via: 'rules', live: false };
        }
        prospect.contactMessage = {
          text: data.text,
          channel: local.message.channel,
          demoLabel: local.message.demoLabel,
          lang: l,
          composedAt: local.message.composedAt,
          via: data.via || 'gemini',
        };
        return { ok: true, message: prospect.contactMessage, via: data.via || 'gemini', live: true };
      });
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return { ok: true, message: local.message, via: 'rules', live: false };
    });
  }

  // Refina en vivo los borradores que esperan aprobación del
  // operador (la misma lista que muestra la cola de aprobación),
  // uno a uno, y llama onDone al terminar (normalmente un
  // re-render). Los borradores ya aprobados o enviados no se
  // tocan; un borrador ya refinado en vivo (via gemini) no se
  // vuelve a pedir; si la llamada en vivo falla, el borrador
  // local queda en su sitio. Resuelve con el nº de borradores
  // revisados. No inventa diagnósticos: un prospecto recién
  // descubierto no tiene diagnóstico ni oferta y no se puede
  // redactar hasta que el operador complete los pasos 3–5.
  function refreshContactDrafts(data, lang, onDone, deps) {
    var list = demoData.awaitingApproval(data).filter(function (p) {
      return !p.contactMessage || p.contactMessage.via !== 'gemini';
    });
    var chain = Promise.resolve();
    list.forEach(function (p) {
      chain = chain.then(function () { return composeContactLive(p, lang, deps); });
    });
    return chain.then(function () {
      if (typeof onDone === 'function') onDone();
      return list.length;
    });
  }

  // ── Browser wiring ───────────────────────────────────────────

  function renderAll(doc, data, lang) {
    var set = function (id, html) {
      var el = doc.getElementById(id);
      if (el) el.innerHTML = html;
    };
    set('steps', renderSteps(data, lang));
    set('metrics', renderMetrics(data.metrics, lang));
    set('crm', renderCrm(data, lang));
    set('followups', renderFollowups(data, lang));
    set('approval', renderApprovalQueue(data, lang));
    set('nocontact', renderDoNotContact(data, lang));
    set('learning', renderLearning(data, lang));
    var toggle = doc.getElementById('lang-toggle');
    if (toggle) toggle.textContent = i18n.translate('lang.toggle', lang);
  }

  function initConsole(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return null;
    var lang = i18n.init(doc);
    var data = demoData.seedDemoData(new Date());
    // Recompute metrics/patterns from the live prospect list so
    // operator actions stay consistent.
    var refreshDerived = function () {
      data.metrics = prospeccion.computeMetrics(data.prospects);
      data.patterns = prospeccion.patternsByNiche(data.prospects);
    };
    renderAll(doc, data, lang);
    // Borradores pendientes de aprobación: refinarlos en vivo con
    // Gemini cuando hay backend configurado; sin backend, la demo
    // sigue con el borrador local por reglas.
    if (backendUrl()) {
      refreshContactDrafts(data, lang, function () { renderAll(doc, data, lang); });
    }
    var toggle = doc.getElementById('lang-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        lang = i18n.toggleLang(lang);
        i18n.saveLang(lang);
        i18n.applyI18n(doc, lang);
        renderAll(doc, data, lang);
      });
    }
    var discoverBtn = doc.getElementById('discover-btn');
    if (discoverBtn) {
      discoverBtn.addEventListener('click', function () {
        var niche = (doc.getElementById('discover-niche') || {}).value || '';
        var city = (doc.getElementById('discover-city') || {}).value || '';
        var found = prospeccion.discoverCandidates(
          data.pool, { niche: niche || undefined, city: city || undefined },
          data.prospects, data.doNotContact);
        found.forEach(function (cand) {
          var res = prospeccion.createProspect(cand, new Date());
          if (res.ok) data.prospects.push(res.prospect);
        });
        refreshDerived();
        renderAll(doc, data, lang);
        // La llamada en vivo: refinar con Gemini los borradores que
        // esperan aprobación (POST /api/contacto, via:'gemini'); sin
        // backend o si falla, el borrador local queda en su sitio.
        if (backendUrl()) {
          refreshContactDrafts(data, lang, function () { renderAll(doc, data, lang); });
        }
      });
    }
    var resetBtn = doc.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        data = demoData.seedDemoData(new Date());
        renderAll(doc, data, lang);
      });
    }
    // Approve buttons are rendered dynamically; delegate clicks.
    doc.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-approve]') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-approve');
      for (var i = 0; i < data.prospects.length; i++) {
        if (data.prospects[i].id === id) {
          prospeccion.approveContact(data.prospects[i]);
          var sent = prospeccion.sendContact(data.prospects[i]);
          if (!sent.ok && data.prospects[i].pipeline === 'calificado') {
            // Approval recorded; send may fail if the pipeline
            // already moved — the console just re-renders.
          }
          break;
        }
      }
      refreshDerived();
      renderAll(doc, data, lang);
    });
    return { data: data, lang: lang };
  }

  return {
    escapeHtml: escapeHtml,
    label: label,
    stageLabel: stageLabel,
    classificationLabel: classificationLabel,
    renderSteps: renderSteps,
    renderMetrics: renderMetrics,
    renderProspectCard: renderProspectCard,
    renderCrm: renderCrm,
    renderFollowups: renderFollowups,
    renderApprovalQueue: renderApprovalQueue,
    renderDoNotContact: renderDoNotContact,
    renderLearning: renderLearning,
    renderAll: renderAll,
    initConsole: initConsole,
    backendUrl: backendUrl,
    composeContactLive: composeContactLive,
    refreshContactDrafts: refreshContactDrafts,
    CONTACT_TIMEOUT_MS: CONTACT_TIMEOUT_MS,
  };
}));
