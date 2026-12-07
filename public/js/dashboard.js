/**
 * dashboard.js — Metrics panel logic for the Comercial V1 (DOM-15)
 *
 * Renders the seed demo data (public/js/demo-data.js) as the metrics
 * panel: the V1 metrics (discovered, qualified, contacts, replies,
 * interested, demos, proposals, sales, revenue, average ticket,
 * reply/demo/close rates, average days to close), the pipeline
 * counts, the pending follow-ups, the operator-approval queue and
 * the learning-by-niche table.
 *
 * State lives in localStorage (demo): the seed is stored once and
 * follow-up completions update it. Pure helpers (priorityBadgeClass,
 * formatFollowupDate, buildDashboardModel) are DOM-free and covered
 * by tests. DOM rendering runs only when `document` exists.
 *
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(
      require('./prospeccion.js'),
      require('./demo-data.js'),
      require('./console.js'),
      require('./i18n.js')
    );
  } else {
    root.ComercialDashboard = factory(
      root.ComercialProspeccion,
      root.ComercialDemoData,
      root.ComercialConsole,
      root.ComercialI18n
    );
  }
}(typeof self !== 'undefined' ? self : this, function (prospeccion, demoData, consoleLib, i18n) {

  'use strict';

  var STORAGE_KEY = 'comercial-v1-dashboard-demo';

  // ── Pure helpers ─────────────────────────────────────────────

  function priorityBadgeClass(priority) {
    if (priority === 'A') return 'priority__badge--a';
    if (priority === 'B') return 'priority__badge--b';
    if (priority === 'C') return 'priority__badge--c';
    return 'priority__badge--d';
  }

  function formatFollowupDate(dueDate, lang) {
    var d = dueDate instanceof Date ? dueDate : new Date(dueDate);
    if (isNaN(d.getTime())) return '';
    var locale = lang === 'es' ? 'es-ES' : 'en-US';
    return d.toLocaleDateString(locale, {
      weekday: 'long', day: 'numeric', month: 'long',
    }) + ' 9:00 AM';
  }

  // Build the view model the panel renders: the approval queue
  // first (human-in-the-loop), then prospects sorted by priority
  // (A → B → C → D, unscored last), then follow-ups, then the
  // metrics and the learning table.
  function buildDashboardModel(data) {
    var prospects = data.prospects || [];
    var order = { A: 0, B: 1, C: 2, D: 3 };
    var sorted = prospects.slice().sort(function (a, b) {
      var oa = order[a.priority];
      var ob = order[b.priority];
      return (oa === undefined ? 9 : oa) - (ob === undefined ? 9 : ob);
    });
    var pipelineCounts = {};
    prospects.forEach(function (p) {
      pipelineCounts[p.pipeline] = (pipelineCounts[p.pipeline] || 0) + 1;
    });
    return {
      approval: demoData.awaitingApproval(data),
      prospects: sorted,
      pipelineCounts: pipelineCounts,
      followups: demoData.pendingFollowups(data),
      metrics: data.metrics || prospeccion.computeMetrics(prospects),
      patterns: data.patterns || prospeccion.patternsByNiche(prospects),
      doNotContact: (data.doNotContact && data.doNotContact.entries) || [],
    };
  }

  // ── Storage (demo) ───────────────────────────────────────────

  function loadData(seedFn) {
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.prospects)) return parsed;
        }
      }
    } catch (e) { /* corrupted demo storage: re-seed */ }
    var data = seedFn();
    saveData(data);
    return data;
  }

  function saveData(data) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) { /* demo storage is best-effort */ }
  }

  function resetData(seedFn) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* ignore */ }
    return loadData(seedFn);
  }

  // ── DOM rendering ────────────────────────────────────────────

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderDashboard(container, data, lang) {
    if (typeof document === 'undefined' || !container) return null;
    var model = buildDashboardModel(data);
    var l = lang || 'es';

    var approvalHTML = model.approval.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Nada esperando aprobación.' : 'Nothing awaiting approval.') + '</p>'
      : '<ul>' + model.approval.map(function (p) {
          return '<li><strong>' + escapeHtml(p.business) + '</strong><br>' +
            escapeHtml(p.contactMessage ? p.contactMessage.text : '') + '</li>';
        }).join('') + '</ul>';

    var pipelineHTML = '<ul class="pipeline-counts">' +
      prospeccion.PIPELINE_STAGES.map(function (s) {
        var n = model.pipelineCounts[s.id] || 0;
        return '<li>' + escapeHtml(s.label[l] || s.label.en) + ': <strong>' + n + '</strong></li>';
      }).join('') + '</ul>';

    var followupsHTML = model.followups.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Sin seguimientos pendientes.' : 'No pending follow-ups.') + '</p>'
      : '<ul class="message-log">' + model.followups.map(function (f) {
          return '<li><strong>' + escapeHtml(f.prospectId) + '</strong> — #' + f.attempt +
            ' (' + escapeHtml(f.angle) + ') · ' + formatFollowupDate(f.dueDate, l) +
            ' <button type="button" class="button button--secondary" data-followup-done="' +
            escapeHtml(f.id) + '">' + (l === 'es' ? 'Marcar hecho' : 'Mark done') + '</button></li>';
        }).join('') + '</ul>';

    var prospectsHTML = model.prospects.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Sin prospectos.' : 'No prospects.') + '</p>'
      : model.prospects.map(function (p) {
          return '<article class="card"><h4>' + escapeHtml(p.business) +
            ' <span class="priority__badge ' + priorityBadgeClass(p.priority) + '">' +
            escapeHtml(p.priority || '—') + '</span></h4><p>' +
            escapeHtml(p.niche) + ' · ' + escapeHtml(p.city) + ' · score ' +
            (typeof p.score === 'number' ? p.score : '—') + ' · ' +
            escapeHtml(consoleLib.stageLabel(p.pipeline, l)) + '</p></article>';
        }).join('');

    container.innerHTML =
      '<section aria-labelledby="approval-title"><h3 id="approval-title">' +
      (l === 'es' ? 'Esperando aprobación del operador' : 'Awaiting operator approval') + '</h3>' + approvalHTML + '</section>' +
      '<section aria-labelledby="metrics-title"><h3 id="metrics-title">' +
      (l === 'es' ? 'Métricas' : 'Metrics') + '</h3>' +
      consoleLib.renderMetrics(model.metrics, l) + '</section>' +
      '<section aria-labelledby="pipeline-title"><h3 id="pipeline-title">' +
      (l === 'es' ? 'Pipeline' : 'Pipeline') + '</h3>' + pipelineHTML + '</section>' +
      '<section aria-labelledby="followups-title"><h3 id="followups-title">' +
      (l === 'es' ? 'Seguimientos pendientes' : 'Pending follow-ups') + '</h3>' + followupsHTML + '</section>' +
      '<section aria-labelledby="prospects-title"><h3 id="prospects-title">' +
      (l === 'es' ? 'Prospectos por prioridad' : 'Prospects by priority') + '</h3><div class="dashboard__grid">' + prospectsHTML + '</div></section>' +
      '<section aria-labelledby="learning-title"><h3 id="learning-title">' +
      (l === 'es' ? 'Aprendizaje por nicho' : 'Learning by niche') + '</h3>' +
      consoleLib.renderLearning({ patterns: model.patterns }, l) + '</section>';

    Array.prototype.forEach.call(container.querySelectorAll('[data-followup-done]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-followup-done');
        data.followups.forEach(function (f) {
          if (f.id === id) prospeccion.markFollowupDone(f);
        });
        saveData(data);
        renderDashboard(container, data, lang);
      });
    });

    return model;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    priorityBadgeClass: priorityBadgeClass,
    formatFollowupDate: formatFollowupDate,
    buildDashboardModel: buildDashboardModel,
    loadData: loadData,
    saveData: saveData,
    resetData: resetData,
    renderDashboard: renderDashboard,
  };
}));
