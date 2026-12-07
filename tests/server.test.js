/**
 * tests/server.test.js — HTTP endpoints of the Comercial V1 backend
 *
 * The live Gemini call itself is NOT tested here: it needs the free
 * key, which the Supervisor recovers in AI Studio at deploy time.
 * The server is started on an ephemeral port with plain node http —
 * no test framework, no extra deps beyond the server's own.
 *
 * Run: node --test tests/server.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var http = require('http');
var server = require('../server/server.js');
var catalog = require('../public/js/catalog.js');
var prospeccion = require('../public/js/prospeccion.js');

var PORT = 0;
var srv = null;

test.before(function () {
  return new Promise(function (resolve, reject) {
    srv = server.listen(0, '127.0.0.1', function () {
      PORT = srv.address().port;
      resolve();
    });
    srv.on('error', reject);
  });
});

test.after(function () {
  return new Promise(function (resolve) { srv.close(resolve); });
});

function request(method, path, body) {
  return new Promise(function (resolve, reject) {
    var payload = body ? JSON.stringify(body) : null;
    var req = http.request({
      host: '127.0.0.1', port: PORT, path: path, method: method,
      headers: payload
        ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
        : {},
    }, function (res) {
      var chunks = '';
      res.on('data', function (c) { chunks += c; });
      res.on('end', function () {
        var parsed = null;
        try { parsed = JSON.parse(chunks); } catch (e) { parsed = null; }
        resolve({ status: res.statusCode, body: parsed, raw: chunks });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function qualifiedProspect() {
  var res = prospeccion.createProspect({
    id: 'pros-http-1', business: 'Café Demo', contact: 'Lucía Demo',
    phone: '(305) 555-0111', web: 'https://cafedemo.example.com',
    city: 'Miami', country: 'Estados Unidos', niche: 'restaurante',
    source: 'google-maps',
  });
  var p = res.prospect;
  prospeccion.diagnoseProspect(p, [
    { problem: 'El equipo no tiene cobertura dental', evidence: 'La web no menciona beneficios', severity: 5, type: 'sin_cobertura' },
  ]);
  prospeccion.selectOffer(p, catalog);
  prospeccion.buildMicroResult(p, catalog, { monthlySearches: 120, noAnswerRate: 0.35 });
  return p;
}

// ── System prompt (ground truth) ─────────────────────────────────

test('buildSystemPrompt contains the catalogue prices and the never-invent rule', function () {
  var prompt = server.buildSystemPrompt(catalog);
  catalog.listServices().forEach(function (s) {
    assert.ok(prompt.indexOf(s.id) !== -1, 'prompt missing service ' + s.id);
    assert.ok(prompt.indexOf('US$' + s.priceUSD) !== -1, 'prompt missing price of ' + s.id);
  });
  assert.ok(prompt.indexOf('Never invent prices') !== -1);
  assert.ok(prompt.indexOf(catalog.BUSINESS.name) !== -1);
  assert.ok(prompt.indexOf('never claim to be human') !== -1);
});

// ── Rule engine on the server ────────────────────────────────────

test('draftContactWithRules composes the contact message from the diagnosis', function () {
  var p = qualifiedProspect();
  var draft = server.draftContactWithRules(p, 'es');
  assert.strictEqual(draft.ok, true);
  assert.ok(draft.message.text.indexOf('cobertura dental') !== -1);
  assert.ok(draft.message.text.indexOf('42') !== -1);
  assert.strictEqual(draft.message.channel, 'whatsapp-demo');
});

// ── HTTP ─────────────────────────────────────────────────────────

test('GET /api/health reports ok and gemini=false without a key', async function () {
  var r = await request('GET', '/api/health');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.status, 'ok');
  assert.strictEqual(r.body.gemini, false);
});

test('GET /api/catalog returns the dental clinic business and 3 services', async function () {
  var r = await request('GET', '/api/catalog');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.business.name, 'Clínica Dental Sonrisa Miami');
  assert.strictEqual(r.body.services.length, 3);
  assert.strictEqual(r.body.offers.length, 3);
});

test('POST /api/descubrir returns the 1 remaining pool candidate (Yoga Luna)', async function () {
  var r = await request('POST', '/api/descubrir', {});
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.candidates.length, 1);
  assert.strictEqual(r.body.candidates[0].business, 'Estudio Yoga Luna');
});

test('POST /api/descubrir filters by niche and returns nothing for an unknown niche', async function () {
  var r = await request('POST', '/api/descubrir', { niche: 'yoga' });
  assert.strictEqual(r.body.candidates.length, 1);
  var r2 = await request('POST', '/api/descubrir', { niche: 'peluqueria' });
  assert.strictEqual(r2.body.candidates.length, 0);
});

test('POST /api/investigar reports the gaps of a candidate without a website', async function () {
  var r = await request('POST', '/api/investigar', {
    prospect: { business: 'Hotel Demo', city: 'Miami', country: 'Estados Unidos', niche: 'hotel', source: 'directorio' },
  });
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.gaps.indexOf('web') !== -1);
});

test('POST /api/investigar answers 400 without a prospect', async function () {
  var r = await request('POST', '/api/investigar', {});
  assert.strictEqual(r.status, 400);
});

test('POST /api/diagnosticar returns the diagnosis with evidence', async function () {
  var p = qualifiedProspect();
  var r = await request('POST', '/api/diagnosticar', {
    prospect: { business: 'X', city: 'Miami', country: 'Estados Unidos', niche: 'hotel', source: 'directorio' },
    problems: [{ problem: 'Sin cobertura', evidence: 'Web sin beneficios', severity: 5, type: 'sin_cobertura' }],
  });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.diagnosis.problems.length, 1);
  assert.strictEqual(r.body.diagnosis.rejectedWithoutEvidence, 0);
});

test('POST /api/diagnosticar answers 400 without problems', async function () {
  var r = await request('POST', '/api/diagnosticar', { prospect: { business: 'X' }, problems: [] });
  assert.strictEqual(r.status, 400);
});

test('POST /api/priorizar returns score 85 / level A for the P1 factors', async function () {
  var r = await request('POST', '/api/priorizar', {
    prospect: { business: 'X' },
    factors: { intensidad: 9, evidencia: 9, valor: 8, urgencia: 8, capacidad: 9,
      facilidad_demo: 8, facilidad_entrega: 8, compatibilidad: 9, recurrencia: 9, expansion: 7 },
  });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.score.score, 85);
  assert.strictEqual(r.body.score.level, 'A');
});

test('POST /api/contacto with rules=true returns the rule draft (200, via rules)', async function () {
  var r = await request('POST', '/api/contacto', { prospect: qualifiedProspect(), lang: 'es', rules: true });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.via, 'rules');
  assert.ok(r.body.text.indexOf('cobertura dental') !== -1);
});

test('POST /api/contacto without rules answers 503 without a Gemini key (like Aura)', async function () {
  var r = await request('POST', '/api/contacto', { prospect: qualifiedProspect(), lang: 'es' });
  assert.strictEqual(r.status, 503);
  assert.ok(r.body.error);
});

test('POST /api/contacto answers 400 without a prospect', async function () {
  var r = await request('POST', '/api/contacto', { rules: true });
  assert.strictEqual(r.status, 400);
});

test('POST /api/clasificar classifies «Me interesa, ¿cuánto cuesta?» as solicita_precio', async function () {
  var r = await request('POST', '/api/clasificar', { text: 'Me interesa, ¿cuánto cuesta?' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.state, 'solicita_precio');
});

test('POST /api/clasificar answers 400 without text', async function () {
  var r = await request('POST', '/api/clasificar', {});
  assert.strictEqual(r.status, 400);
});

test('GET /api/crm returns the 6 seeded prospects', async function () {
  var r = await request('GET', '/api/crm');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.prospects.length, 6);
});

test('GET /api/metricas returns the seed metrics (6 discovered, 1 sale, US$1490)', async function () {
  var r = await request('GET', '/api/metricas');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.descubiertos, 6);
  assert.strictEqual(r.body.ventas, 1);
  assert.strictEqual(r.body.ingresos, 1490);
});

test('GET /api/aprendizaje returns one pattern per niche', async function () {
  var r = await request('GET', '/api/aprendizaje');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.patterns.length, 6);
});

test('GET /api/seguimientos returns the 2 seeded pending follow-ups', async function () {
  var r = await request('GET', '/api/seguimientos');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.followups.length, 2);
});

test('POST /api/seguimiento creates a follow-up for a seeded prospect (201)', async function () {
  var r = await request('POST', '/api/seguimiento', { prospectId: 'pros-brisa' });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.body.prospectId, 'pros-brisa');
  assert.strictEqual(r.body.attempt, 1);
  var r2 = await request('GET', '/api/seguimientos');
  assert.strictEqual(r2.body.followups.length, 3);
});

test('POST /api/seguimiento answers 404 for an unknown prospectId', async function () {
  var r = await request('POST', '/api/seguimiento', { prospectId: 'pros-nope' });
  assert.strictEqual(r.status, 404);
});

test('the frontend index is served statically', async function () {
  var r = await request('GET', '/index.html');
  assert.strictEqual(r.status, 200);
  assert.ok(r.raw.indexOf('Especialista Comercial V1') !== -1);
});
