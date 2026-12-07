/**
 * i18n.js — EN/ES dictionary + toggle for the Comercial V1 (DOM-15)
 *
 * The whole interface is bilingual: EN is the default, ES is one
 * click away. This module covers the static interface strings of
 * index.html (prospection console + CRM) and dashboard.html
 * (metrics panel). Dynamic content (prospect names, pipeline
 * stages, follow-up angles) is rendered by console.js /
 * dashboard.js from prospeccion.js in the active language.
 *
 * Usage (browser):
 *   ComercialI18n.init();                 // detect + apply saved/detected lang
 *   ComercialI18n.toggleLang();           // switch es <-> en, persist, re-apply
 *   ComercialI18n.applyI18n(document, 'en');
 *
 * Elements use data-i18n="key" (textContent), data-i18n-placeholder
 * (placeholder attribute) and data-i18n-aria-label (aria-label).
 *
 * Pure core (translate, toggle) is DOM-free and unit-tested in
 * tests/i18n.test.js. No ES module syntax — classic script for
 * GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();          // Node / tests
  } else {
    root.ComercialI18n = factory();      // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  'use strict';

  var STORAGE_KEY = 'comercial-v1-lang';
  var DEFAULT_LANG = 'en';

  // ── Dictionary ───────────────────────────────────────────────
  // Every key exists in EN and ES. Values are interface labels
  // only — no prices, hours or business facts live here (those
  // come from catalog.js, never invented).

  var STRINGS = {
    'nav.console':    { en: 'Prospection console', es: 'Consola de prospección' },
    'nav.crm':        { en: 'CRM', es: 'CRM' },
    'nav.metrics':    { en: 'Metrics', es: 'Métricas' },
    'nav.dashboard':  { en: 'Metrics panel', es: 'Panel de métricas' },
    'hero.title':     { en: 'Outbound prospection, with follow-up, for your business',
                        es: 'Prospección saliente, con seguimiento, para tu negocio' },
    'hero.subtitle':  { en: 'The Comercial finds businesses, researches them from public information, scores them, writes to them, classifies their replies and follows up — in 11 visible steps.',
                        es: 'El Comercial encuentra negocios, los investiga con información pública, los califica, les escribe, clasifica sus respuestas y les hace seguimiento — en 11 pasos visibles.' },
    'hero.demoNote':  { en: 'Demo — fictional businesses, demo prices, simulated WhatsApp, no real prospect is contacted.',
                        es: 'Demo — negocios ficticios, precios de demo, WhatsApp simulado, ningún prospecto real es contactado.' },
    'sections.steps':   { en: 'The 11 steps', es: 'Los 11 pasos' },
    'sections.crm':     { en: 'CRM — prospects', es: 'CRM — prospectos' },
    'sections.metrics': { en: 'Metrics', es: 'Métricas' },
    'sections.discover': { en: 'Discover prospects', es: 'Descubrir prospectos' },
    'sections.followups': { en: 'Pending follow-ups', es: 'Seguimientos pendientes' },
    'sections.approval': { en: 'Awaiting operator approval', es: 'Esperando aprobación del operador' },
    'sections.nocontact': { en: 'Do-not-contact list', es: 'Lista de no contactar' },
    'sections.learning': { en: 'Learning by niche', es: 'Aprendizaje por nicho' },
    'footer.text':    { en: 'Clínica Dental Sonrisa Miami is a fictional business created for this demo. Fictional address and phone. The Comercial is AI-assisted prospection: it works only with public information and demo data.',
                        es: 'Clínica Dental Sonrisa Miami es un negocio ficticio creado para esta demo. Dirección y teléfono ficticios. El Comercial es prospección asistida por IA: trabaja solo con información pública y datos de demo.' },
    'console.discoverBtn': { en: 'Discover', es: 'Descubrir' },
    'console.reset':  { en: 'Reset demo data', es: 'Restablecer datos demo' },
    'console.approve': { en: 'Approve & send', es: 'Aprobar y enviar' },
    'console.pause':  { en: 'Pause', es: 'Pausar' },
    'console.resume': { en: 'Resume', es: 'Reanudar' },
    'console.takeControl': { en: 'Take control', es: 'Tomar control' },
    'dashboard.title': { en: 'Today: pipeline, follow-ups and revenue',
                         es: 'Hoy: pipeline, seguimientos e ingresos' },
    'dashboard.demoNote': { en: 'Demo — fictional data for today; the WhatsApp channel is simulated, no real WhatsApp.',
                            es: 'Demo — datos ficticios de hoy; el canal de WhatsApp es simulado, sin WhatsApp real.' },
    'dashboard.reset': { en: 'Reset demo data', es: 'Restablecer datos demo' },
    'lang.toggle':    { en: 'Español', es: 'English' },
    'metrics.discovered': { en: 'Discovered', es: 'Descubiertos' },
    'metrics.qualified': { en: 'Qualified', es: 'Calificados' },
    'metrics.contacts': { en: 'Contacts', es: 'Contactos' },
    'metrics.replies': { en: 'Replies', es: 'Respuestas' },
    'metrics.interested': { en: 'Interested', es: 'Interesados' },
    'metrics.demos': { en: 'Demos', es: 'Demos' },
    'metrics.proposals': { en: 'Proposals', es: 'Propuestas' },
    'metrics.sales': { en: 'Sales', es: 'Ventas' },
    'metrics.revenue': { en: 'Revenue (US$)', es: 'Ingresos (US$)' },
    'metrics.avgTicket': { en: 'Average ticket (US$)', es: 'Ticket promedio (US$)' },
    'metrics.replyRate': { en: 'Reply rate (%)', es: 'Tasa de respuesta (%)' },
    'metrics.demoRate': { en: 'Demo rate (%)', es: 'Tasa de demo (%)' },
    'metrics.closeRate': { en: 'Close rate (%)', es: 'Tasa de cierre (%)' },
    'metrics.avgCloseDays': { en: 'Avg. days to close', es: 'Tiempo medio de cierre (días)' },
  };

  // ── Core (DOM-free) ──────────────────────────────────────────

  function normalizeLang(lang) {
    return lang === 'es' ? 'es' : 'en';
  }

  function translate(key, lang) {
    var entry = STRINGS[key];
    if (!entry) return '';
    return entry[normalizeLang(lang)] || entry.en || '';
  }

  function toggleLang(lang) {
    return normalizeLang(lang) === 'es' ? 'en' : 'es';
  }

  function detectLang(navigatorLang) {
    var nav = (navigatorLang || '').toLowerCase();
    return nav.indexOf('es') === 0 ? 'es' : 'en';
  }

  function getSavedLang(storage) {
    try {
      var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!store) return null;
      var saved = store.getItem(STORAGE_KEY);
      return saved === 'es' || saved === 'en' ? saved : null;
    } catch (e) { return null; }
  }

  function saveLang(lang, storage) {
    try {
      var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (store) store.setItem(STORAGE_KEY, normalizeLang(lang));
    } catch (e) { /* demo storage is best-effort */ }
  }

  // ── DOM ──────────────────────────────────────────────────────

  function applyI18n(root, lang) {
    if (typeof document === 'undefined' || !root || !root.querySelectorAll) return 0;
    var l = normalizeLang(lang);
    var updated = 0;
    var els = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      var text = translate(key, l);
      if (text) { els[i].textContent = text; updated++; }
    }
    var ph = root.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < ph.length; j++) {
      var ptext = translate(ph[j].getAttribute('data-i18n-placeholder'), l);
      if (ptext) { ph[j].setAttribute('placeholder', ptext); updated++; }
    }
    var al = root.querySelectorAll('[data-i18n-aria-label]');
    for (var k = 0; k < al.length; k++) {
      var atext = translate(al[k].getAttribute('data-i18n-aria-label'), l);
      if (atext) { al[k].setAttribute('aria-label', atext); updated++; }
    }
    if (root === document || (root && root.documentElement)) {
      var html = root.documentElement || (typeof document !== 'undefined' ? document.documentElement : null);
      if (html) html.setAttribute('lang', l);
    }
    return updated;
  }

  function init(root) {
    var doc = root || (typeof document !== 'undefined' ? document : null);
    if (!doc) return DEFAULT_LANG;
    var navLang = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language : '';
    var lang = getSavedLang() || detectLang(navLang);
    applyI18n(doc, lang);
    return lang;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_LANG: DEFAULT_LANG,
    STRINGS: STRINGS,
    normalizeLang: normalizeLang,
    translate: translate,
    toggleLang: toggleLang,
    detectLang: detectLang,
    getSavedLang: getSavedLang,
    saveLang: saveLang,
    applyI18n: applyI18n,
    init: init,
  };
}));
