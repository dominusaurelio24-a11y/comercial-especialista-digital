/**
 * server.js — Comercial V1 backend (DOM-15)
 *
 * Same pattern as Aura (specialist #1) and DOM-06: Node + Express,
 * static frontend served from ../public, Gemini free tier via
 * GEMINI_API_KEY from process.env (server/.env, never committed,
 * never sent to the browser).
 *
 * This backend serves OUTBOUND prospection (V1, 11 steps), not the
 * DOM-06 inbound chat. Routes:
 *
 *   GET  /api/health        — { status, gemini, model }
 *   GET  /api/catalog       — business + services + offers (demo prices)
 *   POST /api/descubrir     — candidates from the demo discovery pool
 *   POST /api/investigar    — public-field gaps of a candidate
 *   POST /api/diagnosticar  — diagnosis (problem → evidence → impact)
 *   POST /api/priorizar     — scoring (10 factors) + level A/B/C/D
 *   POST /api/contacto      — contact message: rule draft, or
 *                              Gemini-refined text (503 without a key)
 *   POST /api/clasificar    — reply classification (12 states)
 *   POST /api/seguimiento   — create a follow-up for a prospect
 *   GET  /api/seguimientos  — pending follow-ups (seeded + created)
 *   GET  /api/crm           — seeded prospects (CRM)
 *   GET  /api/metricas      — V1 metrics panel
 *   GET  /api/aprendizaje   — learning patterns by niche
 *
 * How /api/contacto works: the rule-based engine (prospeccion.js)
 * composes the draft first — observation + problem + value +
 * micro-result + call to action — so every fact in the message
 * comes from the prospect's own diagnosis, never from the model.
 * Gemini then refines the wording in the prospect's language,
 * guided by the rule draft and the catalogue as ground truth. If
 * Gemini is not configured the endpoint answers 503 (like Aura)
 * and the frontend falls back to the rule-based draft silently,
 * so the demo never breaks. If the Gemini call itself fails the
 * endpoint answers 502 for the same reason. Pass
 * { "rules": true } to get the rule-based draft without Gemini.
 *
 * The Gemini model is GEMINI_MODEL in env (default
 * 'gemini-flash-lite-latest', same as Aura/DOM-06); the Supervisor
 * confirms the exact model at deploy time. The live call is verified
 * at deploy, when the Supervisor recovers the Gemini API key in AI
 * Studio and sets it in the Render env — the key is never written
 * in the repo, the board or the chat.
 *
 * Run:
 *   cd server && npm install && node server.js
 */

'use strict';

require('dotenv').config();

var express = require('express');
var cors = require('cors');
var path = require('path');
var GoogleGenerativeAI = null;
try {
  GoogleGenerativeAI = require('@google/generative-ai').GoogleGenerativeAI;
} catch (e) {
  // @google/generative-ai not installed (npm install not run yet):
  // the server still starts and serves the rule-based endpoints;
  // /api/contacto answers 503 until the dependency is installed.
  console.warn('[Comercial V1] @google/generative-ai not installed — run npm install in server/');
}

// ── Load shared modules from public/js ─────────────────────────

var catalog = require('../public/js/catalog.js');
var prospeccion = require('../public/js/prospeccion.js');
var demoDataLib = require('../public/js/demo-data.js');

// ── System prompt (catalogue as ground truth) ──────────────────

function buildSystemPrompt(cat) {
  var services = cat.listServices().map(function (s) {
    return '- ' + s.id + ' | ' + s.name.en + ' | ' + s.name.es +
      ' | from US$' + s.priceUSD;
  }).join('\n');
  var b = cat.BUSINESS;
  return 'You are the Comercial Specialist (Especialista Comercial) of ' + b.name +
    ', a fictional dental clinic in Miami, FL (demo business).\n\n' +
    'Business details:\n' +
    '- Address: ' + b.address + '\n' +
    '- Phone: ' + b.phone + '\n' +
    '- Hours: ' + cat.HOURS.label.en + '\n\n' +
    'Services (id | name EN | name ES | demo price):\n' + services + '\n\n' +
    'Behaviour rules:\n' +
    '1. Always be warm, professional, and brief (under 120 words).\n' +
    '2. Draft outbound contact messages in the requested language (Spanish or English).\n' +
    '3. Answer ONLY from the catalogue above and the prospect diagnosis given in the request. Never invent prices, hours, availability, testimonials or real-business data. If unsure, say so honestly.\n' +
    '4. Never repeat a micro-result number differently from the one in the request — the numbers come from the prospection engine, not from you.\n' +
    '5. A contact message is: observation + problem + value + micro-result + call to action. It seeks a conversation, not an immediate close. Never spam.\n' +
    '6. Never ask for payment data. This is a demo: no real payments, no real WhatsApp.\n' +
    '7. If asked who you are, say you are the Comercial Specialist of ' + b.name + '. Never call yourself an "assistant", "asistente", "AI assistant" or "AI Commercial Assistant", and never claim to be human. Sign every contact message as the Comercial Specialist of ' + b.name + ' — never as "AI Commercial Assistant" or any form of "assistant".\n' +
    '8. LANGUAGE: write the whole message in the requested language. If any evidence or fact in the request is in Spanish, translate it into the message language — keep every fact and number exactly, but never leave Spanish text inside an English message (or vice versa).';
}

// ── Gemini setup ───────────────────────────────────────────────

var GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
var GEMINI_KEY = process.env.GEMINI_API_KEY;
var geminiModel = null;

if (GEMINI_KEY && GoogleGenerativeAI) {
  try {
    var genAI = new GoogleGenerativeAI(GEMINI_KEY);
    geminiModel = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: buildSystemPrompt(catalog),
    });
    console.log('[Comercial V1] Gemini model loaded: ' + GEMINI_MODEL);
  } catch (err) {
    console.error('[Comercial V1] Failed to init Gemini:', err.message);
  }
} else if (!GEMINI_KEY) {
  console.warn('[Comercial V1] GEMINI_API_KEY not set — /api/contacto will return 503');
}

// ── In-memory store (seeded demo data) ─────────────────────────

var _data = demoDataLib.seedDemoData(new Date());

function findProspect(id) {
  for (var i = 0; i < _data.prospects.length; i++) {
    if (_data.prospects[i].id === id) return _data.prospects[i];
  }
  return null;
}

function pendingFollowups() {
  return _data.followups.filter(function (f) { return f.status === 'pending'; });
}

// ── Rule-based contact draft (exported for tests) ──────────────

function draftContactWithRules(prospect, lang) {
  return prospeccion.composeContact(prospect, lang);
}

// ── Express ────────────────────────────────────────────────────

var app = express();
var PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the public folder so the same Node process can serve the full site.
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── GET /api/health ────────────────────────────────────────────

app.get('/api/health', function (_req, res) {
  res.json({
    status: 'ok',
    gemini: !!geminiModel,
    model: geminiModel ? GEMINI_MODEL : null,
  });
});

// ── GET /api/catalog ───────────────────────────────────────────

app.get('/api/catalog', function (_req, res) {
  res.json({
    business: catalog.BUSINESS,
    hours: catalog.HOURS,
    services: catalog.listServices(),
    offers: catalog.listOffers(),
  });
});

// ── POST /api/descubrir ────────────────────────────────────────
// Body: { niche?, city?, source? } — candidates from the demo
// discovery pool, excluding duplicates and do-not-contact entries.

app.post('/api/descubrir', function (req, res) {
  var body = req.body || {};
  var found = prospeccion.discoverCandidates(
    _data.pool, { niche: body.niche, city: body.city, source: body.source },
    _data.prospects, _data.doNotContact);
  return res.json({ candidates: found });
});

// ── POST /api/investigar ───────────────────────────────────────
// Body: { prospect: {...} } — public-field gaps (never invented).

app.post('/api/investigar', function (req, res) {
  var prospect = (req.body || {}).prospect;
  if (!prospect || typeof prospect !== 'object') {
    return res.status(400).json({ error: 'prospect is required' });
  }
  return res.json(prospeccion.investigateProspect(prospect));
});

// ── POST /api/diagnosticar ─────────────────────────────────────
// Body: { prospect: {...}, problems: [{ problem, evidence, ... }] }

app.post('/api/diagnosticar', function (req, res) {
  var body = req.body || {};
  var prospect = body.prospect;
  if (!prospect || typeof prospect !== 'object') {
    return res.status(400).json({ error: 'prospect is required' });
  }
  if (!Array.isArray(body.problems) || !body.problems.length) {
    return res.status(400).json({ error: 'problems (non-empty array) is required' });
  }
  var diagnosis = prospeccion.diagnoseProspect(prospect, body.problems);
  return res.json({ diagnosis: diagnosis, prospect: prospect });
});

// ── POST /api/priorizar ────────────────────────────────────────
// Body: { prospect: {...}, factors: { intensidad: 0..10, ... } }

app.post('/api/priorizar', function (req, res) {
  var body = req.body || {};
  var prospect = body.prospect;
  if (!prospect || typeof prospect !== 'object') {
    return res.status(400).json({ error: 'prospect is required' });
  }
  if (!body.factors || typeof body.factors !== 'object') {
    return res.status(400).json({ error: 'factors is required' });
  }
  var scored = prospeccion.scoreProspect(body.factors);
  prospect.score = scored.score;
  prospect.priority = scored.level;
  prospect.scoreDetail = scored;
  return res.json({ score: scored, prospect: prospect });
});

// ── POST /api/contacto ─────────────────────────────────────────
// Body: { prospect: {...}, lang?: 'es'|'en', rules?: true }
// rules=true → rule-based draft (200, no Gemini needed).
// Otherwise Gemini refines the draft; 503 without a key.

app.post('/api/contacto', async function (req, res) {
  var body = req.body || {};
  var prospect = body.prospect;
  if (!prospect || typeof prospect !== 'object') {
    return res.status(400).json({ error: 'prospect is required' });
  }
  var lang = body.lang === 'es' ? 'es' : 'en';
  var draft = draftContactWithRules(prospect, lang);
  if (!draft.ok) {
    return res.status(400).json({ error: draft.error });
  }
  if (body.rules === true) {
    return res.json({ text: draft.message.text, message: draft.message, via: 'rules' });
  }
  if (!geminiModel) {
    return res.status(503).json({ error: 'AI backend not configured — missing GEMINI_API_KEY' });
  }
  var context = 'Prospect diagnosis (ground truth, do not change the facts or numbers):\n' +
    '- business: ' + prospect.business + ' (' + prospect.niche + ', ' + prospect.city + ')\n' +
    '- problems with evidence: ' + JSON.stringify(prospect.diagnosis.problems) + '\n' +
    '- selected offer: ' + JSON.stringify(prospect.selectedOffer) + '\n' +
    '- micro-result: ' + JSON.stringify(prospect.microResult) + '\n' +
    '- rule-engine draft (same facts, your wording may differ): ' + draft.message.text + '\n' +
    'Rewrite the contact message in ' + (lang === 'es' ? 'Spanish' : 'English') +
    ', translating any Spanish evidence into that language, keeping every fact and number exactly.';
  try {
    var result = await geminiModel.generateContent(context);
    var text = result.response.text().trim() || draft.message.text;
    return res.json({
      text: text,
      message: { text: text, channel: 'whatsapp-demo', lang: lang },
      draft: draft.message.text,
      via: 'gemini',
    });
  } catch (err) {
    console.error('[Comercial V1] /api/contacto Gemini error:', err.message);
    return res.status(502).json({ error: 'Gemini request failed: ' + err.message });
  }
});

// ── POST /api/clasificar ───────────────────────────────────────
// Body: { text: "..." } — reply classification (12 states).

app.post('/api/clasificar', function (req, res) {
  var text = (req.body || {}).text;
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'text is required' });
  }
  var result = prospeccion.classifyReply(text);
  return res.json(result);
});

// ── POST /api/seguimiento ──────────────────────────────────────
// Body: { prospectId: "..." } — creates the next follow-up for a
// seeded prospect (a different angle each time, never a repeat).

app.post('/api/seguimiento', function (req, res) {
  var prospectId = (req.body || {}).prospectId;
  if (!prospectId || typeof prospectId !== 'string') {
    return res.status(400).json({ error: 'prospectId is required' });
  }
  var prospect = findProspect(prospectId);
  if (!prospect) {
    return res.status(404).json({ error: 'prospect not found: ' + prospectId });
  }
  var followup = prospeccion.createFollowup(prospect, new Date());
  _data.followups.push(followup);
  return res.status(201).json(followup);
});

// ── GET /api/seguimientos ──────────────────────────────────────

app.get('/api/seguimientos', function (_req, res) {
  return res.json({ followups: pendingFollowups() });
});

// ── GET /api/crm ───────────────────────────────────────────────

app.get('/api/crm', function (_req, res) {
  return res.json({ prospects: _data.prospects });
});

// ── GET /api/metricas ──────────────────────────────────────────

app.get('/api/metricas', function (_req, res) {
  return res.json(prospeccion.computeMetrics(_data.prospects));
});

// ── GET /api/aprendizaje ───────────────────────────────────────

app.get('/api/aprendizaje', function (_req, res) {
  return res.json({ patterns: prospeccion.patternsByNiche(_data.prospects) });
});

// ── Start ──────────────────────────────────────────────────────

if (require.main === module) {
  app.listen(PORT, function () {
    console.log('[Comercial V1] Server listening on http://localhost:' + PORT);
    if (!geminiModel) {
      console.warn('[Comercial V1] WARNING: Gemini not configured. Add GEMINI_API_KEY to server/.env');
    }
  });
}

module.exports = app;
module.exports.buildSystemPrompt = buildSystemPrompt;
module.exports.draftContactWithRules = draftContactWithRules;
module.exports.pendingFollowups = pendingFollowups;
module.exports.findProspect = findProspect;
module.exports.GEMINI_MODEL = GEMINI_MODEL;
