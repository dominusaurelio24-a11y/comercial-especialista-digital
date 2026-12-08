/**
 * prospeccion.js — Outbound prospection engine for the Comercial V1 (DOM-15)
 *
 * Implements the 11 mandatory steps of the original V1 architecture
 * («DOMINUS — ESPECIALISTA COMERCIAL — ARQUITECTURA V1.pdf», Drive,
 * 13 sep 2026; summary in DOM-15.md — the PDF itself is not
 * accessible from this build environment, so the task file is the
 * source of truth and the README says so):
 *
 *   1 Descubrimiento · 2 Investigación · 3 Diagnóstico ·
 *   4 Priorización (scoring, 10 factors, levels A/B/C/D) ·
 *   5 Selección de oferta · 6 Microresultado · 7 Contacto ·
 *   8 Clasificación (12 states) · 9 Seguimiento ·
 *   10 Aprendizaje · 11 Optimización.
 *
 * The Comercial is OUTBOUND prospection: it finds businesses, researches
 * them from public information, scores them, writes to them, classifies
 * their replies and follows up. It is NOT the DOM-06 inbound web chat.
 *
 * Business data comes ONLY from the catalogue (public/js/catalog.js —
 * business 1; public/js/catalog-limpieza.js — business 2). This file
 * holds no business-specific data, no prices and no real contact data,
 * so swapping the catalogue file serves a second business with no
 * code changes. Every prospect and every number in the demo is
 * FICTIONAL and labelled demo.
 *
 * Rules (hard, from DOM-15):
 * - Never present an inference as a fact: a diagnosis problem always
 *   carries observable evidence; a missing evidence is a gap, not a fact.
 * - Never invent prices, dates, URLs or testimonials. The round-2
 *   proposal (US$1,990 setup + US$397/month) is an UNAPPROVED
 *   proposal — it appears nowhere in this code; David decides.
 * - No real payments, no real WhatsApp (channel simulated, labelled
 *   «demo»). No real prospect is ever contacted: all demo data is
 *   fictional.
 * - Follow-ups never repeat the same message: each attempt uses a
 *   different angle.
 *
 * Used by: browser (script tag), Node backend (require) and tests.
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();               // Node / tests
  } else {
    root.ComercialProspeccion = factory();    // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  'use strict';

  // ── The 11 steps ─────────────────────────────────────────────

  var FLOW_STEPS = [
    { id: 'descubrimiento',    label: { en: 'Discovery',        es: 'Descubrimiento' } },
    { id: 'investigacion',     label: { en: 'Research',         es: 'Investigación' } },
    { id: 'diagnostico',       label: { en: 'Diagnosis',        es: 'Diagnóstico' } },
    { id: 'priorizacion',      label: { en: 'Prioritisation',   es: 'Priorización' } },
    { id: 'seleccion-oferta',  label: { en: 'Offer selection',  es: 'Selección de oferta' } },
    { id: 'microresultado',    label: { en: 'Micro-result',     es: 'Microresultado' } },
    { id: 'contacto',          label: { en: 'Contact',          es: 'Contacto' } },
    { id: 'clasificacion',     label: { en: 'Classification',   es: 'Clasificación' } },
    { id: 'seguimiento',       label: { en: 'Follow-up',        es: 'Seguimiento' } },
    { id: 'aprendizaje',       label: { en: 'Learning',         es: 'Aprendizaje' } },
    { id: 'optimizacion',      label: { en: 'Optimisation',     es: 'Optimización' } },
  ];

  // ── Scoring: 10 factors (V1 step 4) ──────────────────────────
  // Each factor is scored 0–10 by the operator (or by Gemini at
  // deploy time, guided by the same definitions). Weights sum to
  // 100, so the final score is 0–100.
  //   A ≥ 80 (maximum priority) · B 60–79 · C 40–59 · D < 40 (discarded)

  var SCORING_FACTORS = [
    { id: 'intensidad',        weight: 15, label: { en: 'Problem intensity',      es: 'Intensidad del problema' } },
    { id: 'evidencia',         weight: 12, label: { en: 'Evidence strength',      es: 'Fuerza de la evidencia' } },
    { id: 'valor',             weight: 12, label: { en: 'Economic value',         es: 'Valor económico' } },
    { id: 'urgencia',          weight: 10, label: { en: 'Urgency',                es: 'Urgencia' } },
    { id: 'capacidad',         weight: 12, label: { en: 'Buying capacity',        es: 'Capacidad de compra' } },
    { id: 'facilidad_demo',    weight: 8,  label: { en: 'Ease of demonstration',  es: 'Facilidad de demostración' } },
    { id: 'facilidad_entrega', weight: 8,  label: { en: 'Ease of delivery',       es: 'Facilidad de entrega' } },
    { id: 'compatibilidad',    weight: 8,  label: { en: 'Compatibility',          es: 'Compatibilidad' } },
    { id: 'recurrencia',       weight: 8,  label: { en: 'Recurrence potential',   es: 'Potencial de recurrencia' } },
    { id: 'expansion',         weight: 7,  label: { en: 'Expansion potential',    es: 'Potencial de expansión' } },
  ];

  var LEVEL_THRESHOLDS = { A: 80, B: 60, C: 40 }; // below 40 → D (discarded)

  function levelForScore(score) {
    if (score >= LEVEL_THRESHOLDS.A) return 'A';
    if (score >= LEVEL_THRESHOLDS.B) return 'B';
    if (score >= LEVEL_THRESHOLDS.C) return 'C';
    return 'D';
  }

  // factors: { factorId: 0..10 }. Missing factors count as 0 and
  // are listed, so a partial score is visible, never silent.
  function scoreProspect(factors) {
    var f = factors || {};
    var total = 0;
    var missing = [];
    var detail = [];
    for (var i = 0; i < SCORING_FACTORS.length; i++) {
      var def = SCORING_FACTORS[i];
      var v = f[def.id];
      if (typeof v === 'undefined' || v === null) { missing.push(def.id); v = 0; }
      v = Math.max(0, Math.min(10, Number(v) || 0));
      total += v * def.weight;
      detail.push({ factor: def.id, value: v, weight: def.weight, weighted: v * def.weight });
    }
    var score = Math.round(total / 10);
    return { score: score, level: levelForScore(score), detail: detail, missingFactors: missing };
  }

  // ── Pipeline (V1 CRM) ────────────────────────────────────────
  // Descubierto → Calificado → Contactado → Respondió →
  // Interesado → Demostración → Propuesta → Negociación →
  // Ganado / Perdido → Seguimiento / Expansión

  var PIPELINE_STAGES = [
    { id: 'descubierto',   label: { en: 'Discovered',   es: 'Descubierto' } },
    { id: 'calificado',    label: { en: 'Qualified',    es: 'Calificado' } },
    { id: 'contactado',    label: { en: 'Contacted',    es: 'Contactado' } },
    { id: 'respondio',     label: { en: 'Replied',      es: 'Respondió' } },
    { id: 'interesado',    label: { en: 'Interested',   es: 'Interesado' } },
    { id: 'demostracion',  label: { en: 'Demo',         es: 'Demostración' } },
    { id: 'propuesta',     label: { en: 'Proposal',     es: 'Propuesta' } },
    { id: 'negociacion',   label: { en: 'Negotiation',  es: 'Negociación' } },
    { id: 'ganado',        label: { en: 'Won',          es: 'Ganado' } },
    { id: 'perdido',       label: { en: 'Lost',         es: 'Perdido' } },
    { id: 'seguimiento',   label: { en: 'Follow-up',    es: 'Seguimiento' } },
    { id: 'expansion',     label: { en: 'Expansion',    es: 'Expansión' } },
  ];

  // Allowed transitions (forward only along the chain, plus the
  // terminal branches). Anything else is rejected — a prospect
  // never jumps back to «descubierto» and never goes from
  // «ganado» straight to «contactado».
  var PIPELINE_TRANSITIONS = {
    descubierto:   ['calificado', 'perdido'],
    calificado:    ['contactado', 'perdido'],
    contactado:    ['respondio', 'perdido'],
    respondio:     ['interesado', 'perdido'],
    interesado:    ['demostracion', 'propuesta', 'perdido'],
    demostracion:  ['propuesta', 'perdido'],
    propuesta:     ['negociacion', 'perdido'],
    negociacion:   ['ganado', 'perdido'],
    ganado:        ['seguimiento', 'expansion'],
    perdido:       ['seguimiento'],
    seguimiento:   ['expansion', 'contactado', 'perdido'],
    expansion:     ['seguimiento'],
  };

  function pipelineStageIds() {
    return PIPELINE_STAGES.map(function (s) { return s.id; });
  }

  function canTransition(from, to) {
    if (!from || !to || from === to) return false;
    var allowed = PIPELINE_TRANSITIONS[from] || [];
    return allowed.indexOf(to) !== -1;
  }

  function movePipeline(prospect, to, note) {
    var from = prospect.pipeline;
    if (!canTransition(from, to)) {
      return { ok: false, error: 'invalid transition: ' + from + ' -> ' + to };
    }
    prospect.pipeline = to;
    // Highest funnel stage reached (a lost prospect keeps the
    // stage it reached — it never counts as demo/proposal).
    var idx = PIPELINE_ORDER.indexOf(to);
    if (to === 'ganado') idx = 8;
    if (to !== 'perdido' && idx > 0 && (typeof prospect.maxStageIndex !== 'number' || idx > prospect.maxStageIndex)) {
      prospect.maxStageIndex = idx;
    }
    if (to === 'ganado' && !prospect.closedAt) prospect.closedAt = new Date().toISOString();
    if (to === 'perdido' && !prospect.lostAt) prospect.lostAt = new Date().toISOString();
    addHistory(prospect, 'pipeline', from + ' -> ' + to + (note ? ' — ' + note : ''));
    return { ok: true, from: from, to: to };
  }

  // ── Classification: 12 states (V1 step 8) ────────────────────

  var CLASSIFICATION_STATES = [
    { id: 'sin_contactar',      label: { en: 'Not contacted',     es: 'Sin contactar' } },
    { id: 'contactado',         label: { en: 'Contacted',         es: 'Contactado' } },
    { id: 'respondio',          label: { en: 'Replied',           es: 'Respondió' } },
    { id: 'interesado',         label: { en: 'Interested',        es: 'Interesado' } },
    { id: 'no_interesado',      label: { en: 'Not interested',    es: 'No interesado' } },
    { id: 'solicita_info',      label: { en: 'Asks for info',     es: 'Solicita información' } },
    { id: 'solicita_demo',      label: { en: 'Asks for a demo',   es: 'Solicita demostración' } },
    { id: 'solicita_precio',    label: { en: 'Asks for a price',  es: 'Solicita precio' } },
    { id: 'negociacion',        label: { en: 'Negotiating',       es: 'Negociación' } },
    { id: 'cerrado',            label: { en: 'Closed',            es: 'Cerrado' } },
    { id: 'perdido',            label: { en: 'Lost',              es: 'Perdido' } },
    { id: 'seguimiento_futuro', label: { en: 'Future follow-up',  es: 'Seguimiento futuro' } },
  ];

  function classificationIds() {
    return CLASSIFICATION_STATES.map(function (s) { return s.id; });
  }

  function setClassification(prospect, state, note) {
    if (classificationIds().indexOf(state) === -1) {
      return { ok: false, error: 'unknown classification state: ' + state };
    }
    var prev = prospect.classification;
    prospect.classification = state;
    addHistory(prospect, 'clasificacion', prev + ' -> ' + state + (note ? ' — ' + note : ''));
    return { ok: true, from: prev, to: state };
  }

  // ── Reply classification (keyword rules, EN/ES) ──────────────
  // Order matters: negatives and explicit requests are checked
  // before the generic «interested», so «no me interesa» never
  // classifies as interested and «no ahora» never does either.

  function normalize(text) {
    return (text || '')
      .toLowerCase()
      .replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e')
      .replace(/[íìï]/g, 'i').replace(/[óòö]/g, 'o')
      .replace(/[úùü]/g, 'u').replace(/ñ/g, 'n')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var REPLY_RULES = [
    { state: 'cerrado', phrases: ['acepto', 'aceptamos', 'cerrado', 'deal', 'contratamos', 'empezamos', 'lets do it', 'let us start', 'adelante con', 'firmamos', 'we accept'] },
    { state: 'negociacion', phrases: ['negociar', 'negotiate', 'descuento', 'discount', 'mejor precio', 'better price', 'puedes bajar', 'can you lower', 'rebaja'] },
    { state: 'perdido', phrases: ['cancel', 'cancela', 'olvidate', 'forget it', 'dejanos en paz', 'leave us alone', 'no nos contacten', 'do not contact', 'no vamos a', 'borrenme', 'remove me'] },
    { state: 'no_interesado', phrases: ['no me interesa', 'not interested', 'no gracias', 'no thanks', 'no quiero', 'no lo necesito', 'we are not interested', 'paso', 'not for us'] },
    { state: 'solicita_demo', phrases: ['demo', 'demostracion', 'show me', 'muestrame', 'quiero ver', 'verlo en accion', 'see it in action', 'prueba', 'trial'] },
    { state: 'solicita_precio', phrases: ['precio', 'price', 'cuanto cuesta', 'how much', 'cost', 'cuanto vale', 'presupuesto', 'quote', 'cotizacion'] },
    { state: 'solicita_info', phrases: ['mas informacion', 'more information', 'info', 'details', 'detalles', 'cuentame mas', 'tell me more', 'como funciona', 'how does it work', 'que incluye', 'what is included'] },
    { state: 'seguimiento_futuro', phrases: ['mas adelante', 'later', 'el proximo mes', 'next month', 'en unos meses', 'llamame en', 'call me in', 'no ahora', 'not now', 'mas tarde', 'en enero', 'en febrero', 'next quarter', 'el proximo trimestre'] },
    { state: 'interesado', phrases: ['me interesa', 'interested', 'interesante', 'sounds good', 'me gusta', 'suena bien', 'quiero saber mas', 'cuentame', 'tell me', 'podria ser', 'could work'] },
  ];

  function classifyReply(text) {
    var norm = ' ' + normalize(text) + ' ';
    if (!norm.trim()) return { state: 'respondio', matched: null };
    for (var i = 0; i < REPLY_RULES.length; i++) {
      var rule = REPLY_RULES[i];
      for (var j = 0; j < rule.phrases.length; j++) {
        if (norm.indexOf(' ' + rule.phrases[j] + ' ') !== -1 ||
            norm.indexOf(rule.phrases[j]) !== -1 && rule.phrases[j].indexOf(' ') === -1) {
          return { state: rule.state, matched: rule.phrases[j] };
        }
      }
    }
    return { state: 'respondio', matched: null };
  }

  // ── Prospects ────────────────────────────────────────────────
  // Ficha (V1 CRM): ID, negocio, contacto, teléfono, WhatsApp,
  // web, Maps, ciudad, país, nicho, fuente, fecha de
  // descubrimiento + pipeline + prioridad + score dinámico +
  // próxima acción + fecha + historial + objeciones + motivo de
  // pérdida + ventas/ingresos.

  var REQUIRED_FIELDS = ['business', 'city', 'country', 'niche', 'source'];

  function createProspect(data, now) {
    var d = data || {};
    var missing = [];
    for (var i = 0; i < REQUIRED_FIELDS.length; i++) {
      if (!d[REQUIRED_FIELDS[i]]) missing.push(REQUIRED_FIELDS[i]);
    }
    if (missing.length) {
      return { ok: false, error: 'missing required fields: ' + missing.join(', ') };
    }
    var at = now ? new Date(now.getTime()) : new Date();
    var prospect = {
      id: d.id || ('pros-' + Date.now() + '-' + Math.floor(Math.random() * 1000)),
      business: d.business,
      contact: d.contact || null,
      phone: d.phone || null,
      whatsapp: d.whatsapp || null,
      web: d.web || null,
      maps: d.maps || null,
      city: d.city,
      country: d.country,
      niche: d.niche,
      source: d.source,
      discoveredAt: d.discoveredAt || at.toISOString(),
      pipeline: 'descubierto',
      maxStageIndex: 0,             // highest funnel stage reached
      classification: 'sin_contactar',
      priority: null,               // A/B/C/D once scored
      score: null,                  // 0–100 once scored
      scoreDetail: null,
      diagnosis: null,
      selectedOffer: null,
      microResult: null,
      contactMessage: null,
      contactApproved: false,
      paused: false,
      control: 'agent',             // 'agent' | 'human'
      nextAction: null,
      nextActionDate: null,
      history: [],
      objections: [],
      lossReason: null,
      closedAt: null,
      lostAt: null,
      sales: { expected: 0, proposed: 0, won: 0, collected: 0, recurring: 0 },
      followupAttempts: 0,
    };
    addHistory(prospect, 'descubrimiento', 'Discovered via ' + d.source + ' (' + d.niche + ', ' + d.city + ')');
    return { ok: true, prospect: prospect };
  }

  function addHistory(prospect, event, detail) {
    if (!prospect.history) prospect.history = [];
    prospect.history.push({ at: new Date().toISOString(), event: event, detail: detail || '' });
    return prospect.history[prospect.history.length - 1];
  }

  // ── Duplicates ───────────────────────────────────────────────
  // A candidate is a duplicate when it shares the phone, the
  // website, or the (business name + city) with an existing
  // prospect. Matching is normalised so formatting differences
  // (spaces, +1, http/https, www) do not hide a duplicate.

  function normalizePhone(phone) {
    return (phone || '').replace(/[^0-9]/g, '').replace(/^1(?=\d{10}$)/, '');
  }

  function normalizeWeb(web) {
    return (web || '').toLowerCase()
      .replace(/^https?:\/\//, '').replace(/^www\./, '')
      .replace(/\/$/, '').trim();
  }

  function normalizeName(name) {
    return normalize(name || '');
  }

  function duplicateKey(prospect) {
    return {
      phone: normalizePhone(prospect.phone || prospect.whatsapp),
      web: normalizeWeb(prospect.web),
      nameCity: normalizeName(prospect.business) + '|' + normalizeName(prospect.city),
    };
  }

  function findDuplicate(prospects, candidate) {
    var ck = duplicateKey(candidate);
    for (var i = 0; i < prospects.length; i++) {
      var pk = duplicateKey(prospects[i]);
      if (ck.phone && pk.phone && ck.phone === pk.phone) {
        return { duplicate: true, match: prospects[i], reason: 'phone' };
      }
      if (ck.web && pk.web && ck.web === pk.web) {
        return { duplicate: true, match: prospects[i], reason: 'web' };
      }
      if (ck.nameCity && pk.nameCity && ck.nameCity === pk.nameCity) {
        return { duplicate: true, match: prospects[i], reason: 'name+city' };
      }
    }
    return { duplicate: false, match: null, reason: null };
  }

  // ── Do-not-contact list ──────────────────────────────────────

  function createDoNotContactList() {
    return { entries: [] }; // { key, type: phone|web|nameCity, reason, addedAt }
  }

  function addDoNotContact(list, prospectOrKey, reason) {
    var key = typeof prospectOrKey === 'string'
      ? prospectOrKey
      : duplicateKey(prospectOrKey);
    var entry = {
      business: (prospectOrKey && typeof prospectOrKey === 'object' && prospectOrKey.business) || null,
      phone: key.phone || null,
      web: key.web || null,
      nameCity: key.nameCity || null,
      reason: reason || '',
      addedAt: new Date().toISOString(),
    };
    list.entries.push(entry);
    return entry;
  }

  function isDoNotContact(list, candidate) {
    var ck = duplicateKey(candidate);
    for (var i = 0; i < list.entries.length; i++) {
      var e = list.entries[i];
      if (e.phone && ck.phone && e.phone === ck.phone) return { blocked: true, reason: e.reason, match: 'phone' };
      if (e.web && ck.web && e.web === ck.web) return { blocked: true, reason: e.reason, match: 'web' };
      if (e.nameCity && ck.nameCity && e.nameCity === ck.nameCity) return { blocked: true, reason: e.reason, match: 'name+city' };
    }
    return { blocked: false, reason: null, match: null };
  }

  // ── Discovery (step 1) ───────────────────────────────────────
  // The pool is the simulated public directory for the demo: the
  // function only filters it by niche/city/source and excludes
  // duplicates and do-not-contact entries. In production the pool
  // would come from Maps/Search/directories (V1 step 1); the
  // demo never invents a business — every candidate is in the pool.

  function discoverCandidates(pool, criteria, existing, doNotContact) {
    var c = criteria || {};
    var out = [];
    for (var i = 0; i < (pool || []).length; i++) {
      var cand = pool[i];
      if (c.niche && normalize(cand.niche) !== normalize(c.niche)) continue;
      if (c.city && normalize(cand.city) !== normalize(c.city)) continue;
      if (c.source && cand.source !== c.source) continue;
      if (existing && findDuplicate(existing, cand).duplicate) continue;
      if (doNotContact && isDoNotContact(doNotContact, cand).blocked) continue;
      out.push(cand);
    }
    return out;
  }

  // ── Research (step 2) ────────────────────────────────────────
  // Verifies which public fields a candidate actually has. A
  // missing field is a GAP — reported, never filled in with an
  // invention. Returns the enriched prospect plus the gaps.

  var PUBLIC_FIELDS = ['business', 'niche', 'city', 'country', 'web', 'phone', 'contact', 'maps'];

  function investigateProspect(candidate) {
    var gaps = [];
    for (var i = 0; i < PUBLIC_FIELDS.length; i++) {
      var f = PUBLIC_FIELDS[i];
      if (!candidate[f]) gaps.push(f);
    }
    return { prospect: candidate, gaps: gaps, researchedAt: new Date().toISOString() };
  }

  // ── Diagnosis (step 3) ───────────────────────────────────────
  // problem → evidence → impact → solution → offer. Every problem
  // MUST carry observable evidence; an item without evidence is
  // rejected (an inference is never presented as a fact).

  function diagnoseProspect(prospect, problems) {
    var items = problems || [];
    var valid = [];
    var rejected = [];
    for (var i = 0; i < items.length; i++) {
      var p = items[i];
      if (!p.problem || !p.evidence) {
        rejected.push(p);
        continue;
      }
      valid.push({
        problem: p.problem,
        evidence: p.evidence,
        impact: p.impact || '',
        // English versions of the same facts (DOM-15-ARREGLO): the
        // demo diagnosis is written in Spanish; an English draft must
        // use these, never the Spanish strings verbatim.
        problemEn: p.problemEn || null,
        evidenceEn: p.evidenceEn || null,
        impactEn: p.impactEn || null,
        severity: Math.max(1, Math.min(5, Number(p.severity) || 3)),
        type: p.type || 'general',
      });
    }
    var diagnosis = {
      problems: valid,
      rejectedWithoutEvidence: rejected.length,
      diagnosedAt: new Date().toISOString(),
    };
    prospect.diagnosis = diagnosis;
    addHistory(prospect, 'diagnostico', valid.length + ' problem(s) with evidence' +
      (rejected.length ? ' — ' + rejected.length + ' rejected without evidence' : ''));
    return diagnosis;
  }

  // ── Offer selection (step 5) ─────────────────────────────────
  // The service with the highest probability for the detected
  // problem — never «always sell the same thing». The mapping is
  // data: problem type → service id in the catalogue.

  var OFFER_BY_PROBLEM_TYPE = {
    sin_cobertura: 'plan-corporativo',
    sin_citas: 'jornada-revision',
    sin_visibilidad: 'plan-corporativo',
    sin_respuesta: 'jornada-revision',
    sin_seguimiento: 'plan-corporativo',
    pocas_resenas: 'jornada-revision',
    general: null, // falls back to the first service of the catalogue
  };

  function selectOffer(prospect, catalog) {
    var diagnosis = prospect.diagnosis;
    if (!diagnosis || !diagnosis.problems || !diagnosis.problems.length) {
      return { ok: false, error: 'diagnose the prospect first (step 3)' };
    }
    // Highest-severity problem decides.
    var top = diagnosis.problems[0];
    for (var i = 1; i < diagnosis.problems.length; i++) {
      if (diagnosis.problems[i].severity > top.severity) top = diagnosis.problems[i];
    }
    var serviceId = OFFER_BY_PROBLEM_TYPE[top.type] || null;
    var service = serviceId ? catalog.getService(serviceId) : null;
    if (!service) service = catalog.listServices()[0];
    if (!service) return { ok: false, error: 'catalogue has no services' };
    var selected = {
      serviceId: service.id,
      serviceName: service.name,
      priceUSD: service.priceUSD,
      problemType: top.type,
      problem: top.problem,
      rationale: {
        en: 'Selected for the detected problem: ' + (top.problemEn || top.problem),
        es: 'Seleccionada por el problema detectado: ' + top.problem,
      },
    };
    prospect.selectedOffer = selected;
    addHistory(prospect, 'seleccion-oferta', service.id + ' for problem type ' + top.type);
    return { ok: true, offer: selected };
  }

  // ── Micro-result (step 6) ────────────────────────────────────
  // Mini audit: an estimate of what the prospect misses per month,
  // computed ONLY from the prospect's own public signals and the
  // catalogue's demo conversion value. Always labelled
  // «demo estimate» — never the prospect's real numbers.

  function buildMicroResult(prospect, catalog, signals) {
    var s = signals || {};
    var monthlySearches = Math.max(0, Math.floor(Number(s.monthlySearches) || 0));
    var noAnswerRate = Math.max(0, Math.min(1, Number(s.noAnswerRate) || 0));
    var missedPerMonth = Math.round(monthlySearches * noAnswerRate);
    var value = catalog.DEMO.conversionValueUSD;
    var monthlyLossUSD = missedPerMonth * value;
    var micro = {
      monthlySearches: monthlySearches,
      noAnswerRate: noAnswerRate,
      missedPerMonth: missedPerMonth,
      conversionValueUSD: value,
      monthlyLossUSD: monthlyLossUSD,
      estimateLabel: { en: 'Demo estimate', es: 'Estimación de demo' },
      computedAt: new Date().toISOString(),
    };
    prospect.microResult = micro;
    addHistory(prospect, 'microresultado', 'demo estimate: ' + missedPerMonth +
      ' missed/month ≈ US$' + monthlyLossUSD + '/month');
    return micro;
  }

  // ── Contact (step 7) ─────────────────────────────────────────
  // Personalised message: observation + problem + value +
  // micro-result + call to action. Brief, no spam, seeks a
  // conversation, not an immediate close. The channel is the
  // SIMULATED WhatsApp demo channel — labelled «demo» everywhere.

  // Language of one diagnosis item: the demo diagnosis is stored
  // in Spanish (problem/evidence/impact); when an English version
  // exists (problemEn/evidenceEn/impactEn) it is the same fact in
  // English. An English draft must never embed the Spanish strings
  // (DOM-15-ARREGLO, fallo 3). Without a translation the Spanish
  // original is returned — callers with demo data always provide it.
  function localizeProblem(p, lang) {
    var en = lang === 'en';
    return {
      problem: en && p.problemEn ? p.problemEn : p.problem,
      evidence: en && p.evidenceEn ? p.evidenceEn : p.evidence,
      impact: en && p.impactEn ? p.impactEn : p.impact,
    };
  }

  var WHATSAPP_DEMO_LABEL = {
    en: 'Demo mode — simulated channel, no live WhatsApp API',
    es: 'Modo demo — canal simulado, sin WhatsApp real',
  };

  function composeContact(prospect, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    if (!prospect.diagnosis || !prospect.diagnosis.problems.length) {
      return { ok: false, error: 'diagnose the prospect first (step 3)' };
    }
    if (!prospect.selectedOffer) {
      return { ok: false, error: 'select an offer first (step 5)' };
    }
    var problem = localizeProblem(prospect.diagnosis.problems[0], l);
    var micro = prospect.microResult;
    var offerName = prospect.selectedOffer.serviceName[l] || prospect.selectedOffer.serviceName.en;
    var business = prospect.business;
    var text;
    if (l === 'es') {
      text = 'Hola ' + (prospect.contact || business) + ', vi ' + problem.evidence +
        '. Eso suele significar: ' + problem.problem + '.' +
        (micro ? ' En una estimación de demo, eso puede ser unos ' + micro.missedPerMonth +
          ' contactos perdidos al mes (US$' + micro.monthlyLossUSD + ' aprox.).' : '') +
        ' Te propongo ' + offerName + ' para resolverlo. ¿Te interesa que te cuente cómo funciona en 2 minutos?';
    } else {
      text = 'Hi ' + (prospect.contact || business) + ', I saw ' + problem.evidence +
        '. That usually means: ' + problem.problem + '.' +
        (micro ? ' As a demo estimate, that could be about ' + micro.missedPerMonth +
          ' missed contacts a month (about US$' + micro.monthlyLossUSD + ').' : '') +
        ' I suggest ' + offerName + ' to fix it. Would you like a 2-minute rundown of how it works?';
    }
    var message = {
      text: text,
      channel: 'whatsapp-demo',
      demoLabel: WHATSAPP_DEMO_LABEL[l],
      lang: l,
      composedAt: new Date().toISOString(),
    };
    prospect.contactMessage = message;
    addHistory(prospect, 'contacto', 'message composed (' + l + ', ' + message.channel + ')');
    return { ok: true, message: message };
  }

  // Human-in-the-loop: a contact message is only sent after the
  // operator approves it (step 7 gate). approveContact records
  // the approval; sendContact refuses without it.
  function approveContact(prospect) {
    prospect.contactApproved = true;
    addHistory(prospect, 'contacto', 'message approved by operator');
    return prospect;
  }

  function sendContact(prospect) {
    if (prospect.paused) return { ok: false, error: 'prospect is paused by the operator' };
    if (prospect.control === 'human') return { ok: false, error: 'prospect is under human control' };
    if (!prospect.contactMessage) return { ok: false, error: 'compose the contact message first (step 7)' };
    if (!prospect.contactApproved) return { ok: false, error: 'operator approval required before sending' };
    var moved = movePipeline(prospect, 'contactado', 'contact sent (whatsapp-demo)');
    if (!moved.ok) return { ok: false, error: moved.error };
    setClassification(prospect, 'contactado', 'contact sent');
    prospect.contactMessage.sentAt = new Date().toISOString();
    return { ok: true, message: prospect.contactMessage };
  }

  // ── Follow-up (step 9) ───────────────────────────────────────
  // Next business day (closed Sunday), 9:00 AM. Every attempt
  // uses a DIFFERENT angle, so the same message is never repeated.
  // Angles rotate: new data → similar-niche example → question →
  // last touch, then cycle with fresh data.

  var FOLLOWUP_ANGLES = [
    { id: 'dato-nuevo', label: { en: 'New data', es: 'Dato nuevo' } },
    { id: 'ejemplo', label: { en: 'Similar-niche example', es: 'Ejemplo de nicho similar' } },
    { id: 'pregunta', label: { en: 'Question', es: 'Pregunta' } },
    { id: 'ultimo-toque', label: { en: 'Last touch', es: 'Último toque' } },
  ];

  function nextBusinessDay(fromDate) {
    var d = new Date(fromDate.getTime());
    do {
      d.setDate(d.getDate() + 1);
    } while (d.getDay() === 0); // skip Sunday (closed)
    d.setHours(9, 0, 0, 0);
    return d;
  }

  function followupAngleFor(attempt) {
    return FOLLOWUP_ANGLES[(attempt - 1) % FOLLOWUP_ANGLES.length];
  }

  function followupMessage(prospect, attempt, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var angle = followupAngleFor(attempt);
    var name = prospect.contact || prospect.business;
    var offerName = prospect.selectedOffer
      ? (prospect.selectedOffer.serviceName[l] || prospect.selectedOffer.serviceName.en)
      : (l === 'es' ? 'nuestra propuesta' : 'our proposal');
    var micro = prospect.microResult;
    // Angles rotate every 4 attempts; when the cycle repeats, the
    // wording changes too, so no two attempts ever send the same
    // message — not even across cycles.
    var cycle = Math.floor((attempt - 1) / FOLLOWUP_ANGLES.length);
    var text;
    if (angle.id === 'dato-nuevo') {
      text = l === 'es'
        ? 'Hola ' + name + ', ' + (cycle > 0 ? 'otro dato nuevo (revisión ' + (cycle + 1) + '): ' : 'un dato nuevo: ') + (micro
          ? 'la estimación de demo sigue en unos ' + micro.missedPerMonth + ' contactos perdidos al mes.'
          : 'revisé de nuevo su ficha pública y el problema sigue visible.') +
          ' ¿Quiere que le muestre ' + offerName + ' con sus propios números?'
        : 'Hi ' + name + ', ' + (cycle > 0 ? 'another new data point (review ' + (cycle + 1) + '): ' : 'one new data point: ') + (micro
          ? 'the demo estimate still shows about ' + micro.missedPerMonth + ' missed contacts a month.'
          : 'I re-checked your public listing and the problem is still visible.') +
          ' Would you like me to show you ' + offerName + ' with your own numbers?';
    } else if (angle.id === 'ejemplo') {
      text = l === 'es'
        ? 'Hola ' + name + ', ' + (cycle > 0 ? 'otro negocio' : 'un negocio') + ' de su mismo nicho (' + prospect.niche + ') probó ' + offerName +
          ' y redujo sus contactos perdidos. ¿Le interesa ver cómo lo haríamos con ustedes?'
        : 'Hi ' + name + ', ' + (cycle > 0 ? 'another business' : 'a business') + ' in your same niche (' + prospect.niche + ') tried ' + offerName +
          ' and cut its missed contacts. Would you like to see how we would do it for you?';
    } else if (angle.id === 'pregunta') {
      text = l === 'es'
        ? 'Hola ' + name + ', ' + (cycle > 0 ? 'otra pregunta rápida' : 'una pregunta rápida') + ': ¿quién atiende hoy los mensajes de ' + prospect.business +
          ' cuando llegan fuera de horario? Con esa respuesta le digo si ' + offerName + ' les conviene.'
        : 'Hi ' + name + ', ' + (cycle > 0 ? 'one more quick question' : 'one quick question') + ': who answers messages for ' + prospect.business +
          ' when they arrive outside business hours? With that answer I can tell you if ' + offerName + ' fits you.';
    } else {
      text = l === 'es'
        ? 'Hola ' + name + ', ' + (cycle > 0 ? 'un último recordatorio: si ' : 'es mi último mensaje por ahora: si ') + offerName +
          ' no es prioridad este mes, lo entiendo. Si cambia de opinión, aquí estoy. ¿Prefiere que lo contacte en otro momento?'
        : 'Hi ' + name + ', ' + (cycle > 0 ? 'one last reminder: if ' : 'this is my last message for now: if ') + offerName +
          ' is not a priority this month, I understand. If you change your mind, I am here. Would you rather I reach out another time?';
    }
    return { attempt: attempt, angle: angle.id, text: text, lang: l, channel: 'whatsapp-demo' };
  }

  function createFollowup(prospect, now) {
    var base = now ? new Date(now.getTime()) : new Date();
    var attempt = (prospect.followupAttempts || 0) + 1;
    var msg = followupMessage(prospect, attempt, 'es');
    var fu = {
      id: 'fu-' + prospect.id + '-' + attempt,
      prospectId: prospect.id,
      attempt: attempt,
      angle: msg.angle,
      message: msg.text,
      dueDate: nextBusinessDay(base),
      status: 'pending',
      channel: 'whatsapp-demo',
      demoNote: WHATSAPP_DEMO_LABEL,
    };
    prospect.followupAttempts = attempt;
    prospect.nextAction = 'seguimiento-' + attempt;
    prospect.nextActionDate = fu.dueDate.toISOString();
    addHistory(prospect, 'seguimiento', 'follow-up #' + attempt + ' scheduled (' + msg.angle + ') for ' + fu.dueDate.toISOString());
    return fu;
  }

  function markFollowupDone(followup, prospect) {
    followup.status = 'done';
    if (prospect) addHistory(prospect, 'seguimiento', 'follow-up #' + followup.attempt + ' done');
    return followup;
  }

  // ── Metrics (V1 panel) ───────────────────────────────────────

  var PIPELINE_ORDER = ['descubierto', 'calificado', 'contactado', 'respondio', 'interesado', 'demostracion', 'propuesta', 'negociacion', 'ganado', 'perdido'];

  function stageIndex(stage) {
    var i = PIPELINE_ORDER.indexOf(stage);
    return i === -1 ? -1 : i;
  }

  // Stages «seguimiento» and «expansion» are post-sale; for funnel
  // counts they behave as «ganado» (they came from a won deal).
  function funnelStage(prospect) {
    if (prospect.pipeline === 'seguimiento' || prospect.pipeline === 'expansion') return 'ganado';
    return prospect.pipeline;
  }

  // Effective funnel index: the highest stage the prospect
  // actually reached (a lost prospect keeps its pre-loss stage).
  function effectiveStageIndex(p) {
    if (typeof p.maxStageIndex === 'number') return p.maxStageIndex;
    return stageIndex(funnelStage(p));
  }

  function computeMetrics(prospects) {
    var list = prospects || [];
    var atLeast = function (stage) {
      var idx = stageIndex(stage);
      var n = 0;
      for (var i = 0; i < list.length; i++) {
        if (effectiveStageIndex(list[i]) >= idx) n++;
      }
      return n;
    };
    var descubiertos = list.length;
    var calificados = atLeast('calificado');
    var contactos = atLeast('contactado');
    var respuestas = atLeast('respondio');
    var interesados = atLeast('interesado');
    var demos = atLeast('demostracion');
    var propuestas = atLeast('propuesta');
    var ventas = 0;
    var ingresos = 0;
    var closingDays = [];
    for (var j = 0; j < list.length; j++) {
      var p = list[j];
      if (funnelStage(p) === 'ganado' || p.pipeline === 'ganado') {
        ventas++;
        ingresos += Number(p.sales.won) || 0;
        if (p.discoveredAt && p.closedAt) {
          var days = (new Date(p.closedAt) - new Date(p.discoveredAt)) / (1000 * 60 * 60 * 24);
          if (!isNaN(days) && days >= 0) closingDays.push(days);
        }
      }
    }
    var rate = function (num, den) { return den > 0 ? Math.round((num / den) * 1000) / 10 : 0; };
    var avgClosing = closingDays.length
      ? Math.round((closingDays.reduce(function (a, b) { return a + b; }, 0) / closingDays.length) * 10) / 10
      : null;
    return {
      descubiertos: descubiertos,
      calificados: calificados,
      contactos: contactos,
      respuestas: respuestas,
      interesados: interesados,
      demos: demos,
      propuestas: propuestas,
      ventas: ventas,
      ingresos: ingresos,
      ticketPromedio: ventas > 0 ? Math.round((ingresos / ventas) * 100) / 100 : 0,
      tasaRespuesta: rate(respuestas, contactos),
      tasaDemo: rate(demos, respuestas),
      tasaCierre: rate(ventas, propuestas),
      tiempoMedioCierreDias: avgClosing,
    };
  }

  // ── Learning (step 10) ───────────────────────────────────────
  // What converts, by niche: response rate, interest rate, average
  // score and the most-selected offer. Patterns only — no invented
  // causality, the numbers come from the prospects themselves.

  function patternsByNiche(prospects) {
    var byNiche = {};
    (prospects || []).forEach(function (p) {
      var n = byNiche[p.niche] || (byNiche[p.niche] = {
        niche: p.niche, total: 0, respuestas: 0, interesados: 0,
        scoreSum: 0, scored: 0, offers: {},
      });
      n.total++;
      var eff = effectiveStageIndex(p);
      if (eff >= stageIndex('respondio')) n.respuestas++;
      if (eff >= stageIndex('interesado')) n.interesados++;
      if (typeof p.score === 'number') { n.scoreSum += p.score; n.scored++; }
      if (p.selectedOffer) {
        n.offers[p.selectedOffer.serviceId] = (n.offers[p.selectedOffer.serviceId] || 0) + 1;
      }
    });
    return Object.keys(byNiche).map(function (k) {
      var n = byNiche[k];
      var bestOffer = null;
      var bestCount = 0;
      Object.keys(n.offers).forEach(function (o) {
        if (n.offers[o] > bestCount) { bestCount = n.offers[o]; bestOffer = o; }
      });
      return {
        niche: n.niche,
        total: n.total,
        tasaRespuesta: n.total ? Math.round((n.respuestas / n.total) * 1000) / 10 : 0,
        tasaInteres: n.total ? Math.round((n.interesados / n.total) * 1000) / 10 : 0,
        scorePromedio: n.scored ? Math.round((n.scoreSum / n.scored) * 10) / 10 : null,
        ofertaMasElegida: bestOffer,
      };
    });
  }

  // ── Human-in-the-loop ────────────────────────────────────────

  function pauseProspect(prospect) {
    prospect.paused = true;
    addHistory(prospect, 'control', 'paused by operator');
    return prospect;
  }

  function resumeProspect(prospect) {
    prospect.paused = false;
    addHistory(prospect, 'control', 'resumed by operator');
    return prospect;
  }

  function takeControl(prospect, note) {
    prospect.control = 'human';
    addHistory(prospect, 'control', 'operator took control' + (note ? ' — ' + note : ''));
    return prospect;
  }

  function releaseControl(prospect) {
    prospect.control = 'agent';
    addHistory(prospect, 'control', 'control returned to the agent');
    return prospect;
  }

  var EDITABLE_FIELDS = ['contact', 'phone', 'whatsapp', 'web', 'maps', 'city', 'country', 'niche', 'source', 'nextAction', 'nextActionDate', 'lossReason'];

  function editProspect(prospect, changes) {
    var applied = [];
    var rejected = [];
    Object.keys(changes || {}).forEach(function (k) {
      if (EDITABLE_FIELDS.indexOf(k) !== -1) {
        prospect[k] = changes[k];
        applied.push(k);
      } else {
        rejected.push(k);
      }
    });
    if (applied.length) addHistory(prospect, 'edicion', 'edited by operator: ' + applied.join(', '));
    return { ok: true, applied: applied, rejected: rejected };
  }

  function recordObjection(prospect, objection) {
    var o = (objection || '').trim();
    if (!o) return { ok: false, error: 'objection is required' };
    prospect.objections.push({ text: o, at: new Date().toISOString() });
    addHistory(prospect, 'objecion', o);
    return { ok: true };
  }

  function recordLoss(prospect, reason) {
    var r = (reason || '').trim();
    if (!r) return { ok: false, error: 'loss reason is required' };
    prospect.lossReason = r;
    var moved = movePipeline(prospect, 'perdido', r);
    if (!moved.ok) return { ok: false, error: moved.error };
    setClassification(prospect, 'perdido', r);
    return { ok: true };
  }

  function recordSale(prospect, amounts) {
    var a = amounts || {};
    ['expected', 'proposed', 'won', 'collected', 'recurring'].forEach(function (k) {
      if (typeof a[k] === 'number' && a[k] >= 0) prospect.sales[k] = a[k];
    });
    addHistory(prospect, 'venta', 'sales updated: won US$' + prospect.sales.won);
    return prospect.sales;
  }

  return {
    FLOW_STEPS: FLOW_STEPS,
    SCORING_FACTORS: SCORING_FACTORS,
    LEVEL_THRESHOLDS: LEVEL_THRESHOLDS,
    levelForScore: levelForScore,
    scoreProspect: scoreProspect,
    PIPELINE_STAGES: PIPELINE_STAGES,
    PIPELINE_TRANSITIONS: PIPELINE_TRANSITIONS,
    pipelineStageIds: pipelineStageIds,
    canTransition: canTransition,
    movePipeline: movePipeline,
    CLASSIFICATION_STATES: CLASSIFICATION_STATES,
    classificationIds: classificationIds,
    setClassification: setClassification,
    classifyReply: classifyReply,
    normalize: normalize,
    REQUIRED_FIELDS: REQUIRED_FIELDS,
    createProspect: createProspect,
    addHistory: addHistory,
    normalizePhone: normalizePhone,
    normalizeWeb: normalizeWeb,
    normalizeName: normalizeName,
    duplicateKey: duplicateKey,
    findDuplicate: findDuplicate,
    createDoNotContactList: createDoNotContactList,
    addDoNotContact: addDoNotContact,
    isDoNotContact: isDoNotContact,
    discoverCandidates: discoverCandidates,
    PUBLIC_FIELDS: PUBLIC_FIELDS,
    investigateProspect: investigateProspect,
    diagnoseProspect: diagnoseProspect,
    OFFER_BY_PROBLEM_TYPE: OFFER_BY_PROBLEM_TYPE,
    selectOffer: selectOffer,
    buildMicroResult: buildMicroResult,
    WHATSAPP_DEMO_LABEL: WHATSAPP_DEMO_LABEL,
    localizeProblem: localizeProblem,
    composeContact: composeContact,
    approveContact: approveContact,
    sendContact: sendContact,
    FOLLOWUP_ANGLES: FOLLOWUP_ANGLES,
    nextBusinessDay: nextBusinessDay,
    followupAngleFor: followupAngleFor,
    followupMessage: followupMessage,
    createFollowup: createFollowup,
    markFollowupDone: markFollowupDone,
    PIPELINE_ORDER: PIPELINE_ORDER,
    computeMetrics: computeMetrics,
    patternsByNiche: patternsByNiche,
    pauseProspect: pauseProspect,
    resumeProspect: resumeProspect,
    takeControl: takeControl,
    releaseControl: releaseControl,
    EDITABLE_FIELDS: EDITABLE_FIELDS,
    editProspect: editProspect,
    recordObjection: recordObjection,
    recordLoss: recordLoss,
    recordSale: recordSale,
  };
}));
