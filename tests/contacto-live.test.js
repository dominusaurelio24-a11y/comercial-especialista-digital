/**
 * tests/contacto-live.test.js — DOM-15-ARREGLO: live AI contact draft
 *
 * - Fallo 1: el frente nunca llamaba a POST /api/contacto (ningún
 *   fetch() en public/js/). composeContactLive cablea el borrador a
 *   la IA en vivo con respaldo silencioso al borrador local.
 * - Fallo 2: la firma generada decía «AI Commercial Assistant».
 *   El prompt del sistema ya no dice «assistant»/«asistente».
 * - Fallo 3: el borrador en inglés incrustaba evidencia en español
 *   sin traducir. El borrador en inglés usa ahora las versiones en
 *   inglés de problema y evidencia.
 *
 * La llamada real a Gemini NO se prueba aquí: necesita la clave,
 * que el Supervisor recupera en AI Studio al desplegar. El servidor
 * se levanta en un puerto efímero sin clave (503 sin Gemini).
 *
 * Run: node --test tests/contacto-live.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('fs');
var path = require('path');
var http = require('http');
var prospeccion = require('../public/js/prospeccion.js');
var demoData = require('../public/js/demo-data.js');
var consoleLib = require('../public/js/console.js');
var catalog = require('../public/js/catalog.js');
var server = require('../server/server.js');

var NOW = new Date('2026-12-06T16:00:00Z');

var SPANISH_FRAGMENTS = [
  'La web del café', 'El equipo no tiene cobertura dental',
  'Su perfil de Google', 'No responden mensajes fuera de horario',
  'La web del gimnasio', 'Los entrenadores no tienen cobertura dental',
  'La web de la firma', 'Su web no ofrece reserva de citas',
  'No hay citas en línea', 'La web del taller',
  'La web de la panadería', 'Rotación y ausencias',
];

function seeded() {
  return demoData.seedDemoData(NOW);
}

// ── Fallo 3: el borrador sale en el idioma del mensaje ──────────

test('composeContact in English uses the English problem and evidence', function () {
  var data = seeded();
  var checked = 0;
  data.prospects.forEach(function (p) {
    var r = prospeccion.composeContact(p, 'en');
    if (!r.ok) return; // just discovered: no diagnosis yet, nothing to draft
    checked += 1;
    SPANISH_FRAGMENTS.forEach(function (frag) {
      assert.ok(r.message.text.indexOf(frag) === -1,
        'English draft embeds Spanish: ' + frag + ' in «' + r.message.text + '»');
    });
  });
  assert.ok(checked >= 4, 'expected at least 4 draftable prospects, got ' + checked);
});

test('composeContact in English keeps the English evidence for Café Aroma', function () {
  var p = seeded().prospects[0]; // Café Aroma
  var r = prospeccion.composeContact(p, 'en');
  assert.ok(r.ok);
  assert.ok(r.message.text.indexOf('The café website mentions no employee benefits') !== -1);
  assert.ok(r.message.text.indexOf('The team has no dental coverage') !== -1);
  assert.ok(r.message.text.indexOf('Corporate Dental Plan') !== -1);
});

test('composeContact in Spanish is unchanged (Spanish evidence stays)', function () {
  var p = seeded().prospects[0];
  var r = prospeccion.composeContact(p, 'es');
  assert.ok(r.ok);
  assert.ok(r.message.text.indexOf('La web del café no menciona beneficios') !== -1);
  assert.ok(r.message.text.indexOf('El equipo no tiene cobertura dental') !== -1);
});

test('localizeProblem falls back to the Spanish original without a translation', function () {
  var loc = prospeccion.localizeProblem(
    { problem: 'Problema sin traducir', evidence: 'Evidencia sin traducir' }, 'en');
  assert.strictEqual(loc.problem, 'Problema sin traducir');
  assert.strictEqual(loc.evidence, 'Evidencia sin traducir');
});

test('selectOffer rationale in English uses the translated problem', function () {
  var p = seeded().prospects[0];
  assert.ok(p.selectedOffer.rationale.en.indexOf('The team has no dental coverage') !== -1);
  assert.ok(p.selectedOffer.rationale.en.indexOf('El equipo') === -1);
});

// ── Fallo 2: ningún texto dice «asistente» ni «assistant» ──────

test('buildSystemPrompt never identifies the model as an assistant', function () {
  var prompt = server.buildSystemPrompt(catalog);
  // The word only appears inside the prohibition ("Never call
  // yourself an 'assistant'..."), never as an identity.
  assert.ok(!/you are (the|an)[^.]*assistant/i.test(prompt), 'prompt still identifies as assistant');
  assert.ok(prompt.indexOf('Say you are the AI assistant') === -1);
  assert.ok(prompt.indexOf('Never call yourself an "assistant"') !== -1);
  assert.ok(prompt.indexOf('Comercial Specialist') !== -1);
  assert.ok(prompt.indexOf('Especialista Comercial') !== -1);
  assert.ok(prompt.indexOf('never as "AI Commercial Assistant"') !== -1);
});

test('no frontend or server source says assistant/asistente', function () {
  ['../public/js/console.js', '../public/js/prospeccion.js',
   '../public/js/demo-data.js', '../public/index.html', '../public/js/i18n.js'].forEach(function (rel) {
    var src = fs.readFileSync(path.join(__dirname, rel), 'utf8');
    assert.ok(!/assistant/i.test(src), rel + ' still says assistant');
    assert.ok(!/asistente/i.test(src), rel + ' still says asistente');
  });
  // server.js: the words only appear inside the prohibition in the
  // system prompt, never as the model's identity.
  var serverSrc = fs.readFileSync(path.join(__dirname, '../server/server.js'), 'utf8');
  assert.ok(serverSrc.indexOf('You are the AI commercial prospection assistant') === -1);
  assert.ok(serverSrc.indexOf('Say you are the AI assistant when asked') === -1);
  assert.ok(serverSrc.indexOf('Never call yourself an "assistant"') !== -1);
});

// ── Fallo 1: el frente llama a POST /api/contacto ──────────────

test('console.js reads BACKEND_URL and calls /api/contacto', function () {
  var src = fs.readFileSync(path.join(__dirname, '../public/js/console.js'), 'utf8');
  assert.ok(src.indexOf('BACKEND_URL') !== -1, 'console.js never reads BACKEND_URL');
  assert.ok(src.indexOf('fetch(') !== -1, 'console.js never calls fetch');
  assert.ok(src.indexOf('/api/contacto') !== -1, 'console.js never calls /api/contacto');
});

function stubFetchOk(text, via) {
  var calls = [];
  var fn = function (url, options) {
    calls.push({ url: url, options: options });
    return Promise.resolve({
      ok: true,
      json: function () { return Promise.resolve({ text: text, via: via }); },
    });
  };
  fn.calls = calls;
  return fn;
}

function stubFetchStatus(status) {
  var calls = [];
  var fn = function (url) {
    calls.push(url);
    return Promise.resolve({ ok: false, status: status, json: function () { return Promise.resolve({}); } });
  };
  fn.calls = calls;
  return fn;
}

function qualifiedProspect() {
  var res = prospeccion.createProspect({
    id: 'pros-live-1', business: 'Café Demo', contact: 'Lucía Demo',
    phone: '(305) 555-0111', web: 'https://cafedemo.example.com',
    city: 'Miami', country: 'Estados Unidos', niche: 'restaurante',
    source: 'google-maps',
  });
  var p = res.prospect;
  prospeccion.diagnoseProspect(p, [{
    problem: 'El equipo no tiene cobertura dental',
    problemEn: 'The team has no dental coverage',
    evidence: 'La web no menciona beneficios',
    evidenceEn: 'The website mentions no benefits',
    impact: 'Rotación', impactEn: 'Turnover',
    severity: 5, type: 'sin_cobertura',
  }]);
  prospeccion.selectOffer(p, catalog);
  prospeccion.buildMicroResult(p, catalog, { monthlySearches: 120, noAnswerRate: 0.35 });
  return p;
}

test('composeContactLive uses the Gemini draft and keeps the approval gate', async function () {
  var p = qualifiedProspect();
  var fetchFn = stubFetchOk('Hi Lucía Demo, I saw the website mentions no benefits. Want a 2-minute rundown?', 'gemini');
  var r = await consoleLib.composeContactLive(p, 'en', {
    fetchFn: fetchFn, backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.live, true);
  assert.strictEqual(r.via, 'gemini');
  assert.ok(fetchFn.calls.length === 1, 'expected 1 POST, got ' + fetchFn.calls.length);
  assert.ok(fetchFn.calls[0].url === 'https://backend.example.com/api/contacto');
  assert.strictEqual(p.contactMessage.text,
    'Hi Lucía Demo, I saw the website mentions no benefits. Want a 2-minute rundown?');
  assert.strictEqual(p.contactMessage.via, 'gemini');
  assert.strictEqual(p.contactApproved, false, 'live draft must stay unapproved');
});

test('composeContactLive falls back silently on 503', async function () {
  var p = qualifiedProspect();
  var fetchFn = stubFetchStatus(503);
  var r = await consoleLib.composeContactLive(p, 'en', {
    fetchFn: fetchFn, backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.live, false);
  assert.strictEqual(r.via, 'rules');
  assert.ok(r.message.text.indexOf('The website mentions no benefits') !== -1);
  assert.strictEqual(p.contactApproved, false);
});

test('composeContactLive falls back silently on 502 and on network failure', async function () {
  var p = qualifiedProspect();
  var r502 = await consoleLib.composeContactLive(p, 'en', {
    fetchFn: stubFetchStatus(502), backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(r502.live, false);
  assert.strictEqual(r502.via, 'rules');
  var failing = function () { return Promise.reject(new Error('network down')); };
  var rNet = await consoleLib.composeContactLive(p, 'en', {
    fetchFn: failing, backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(rNet.live, false);
  assert.strictEqual(rNet.via, 'rules');
  assert.ok(rNet.message.text.indexOf('The website mentions no benefits') !== -1);
});

test('composeContactLive without a backend URL never fetches', async function () {
  var p = qualifiedProspect();
  var calls = 0;
  var fetchFn = function () { calls += 1; return Promise.resolve({ ok: true, json: function () { return Promise.resolve({}); } }); };
  var r = await consoleLib.composeContactLive(p, 'en', {
    fetchFn: fetchFn, backendUrl: '', timeoutMs: 5000,
  });
  assert.strictEqual(calls, 0, 'must not fetch without BACKEND_URL');
  assert.strictEqual(r.live, false);
  assert.strictEqual(r.via, 'rules');
});

test('composeContactLive refuses a prospect without diagnosis (no fetch)', async function () {
  var res = prospeccion.createProspect({
    business: 'Nuevo', city: 'Miami', country: 'Estados Unidos',
    niche: 'hotel', source: 'directorio',
  });
  var calls = 0;
  var fetchFn = function () { calls += 1; return Promise.resolve({ ok: true, json: function () { return Promise.resolve({}); } }); };
  var r = await consoleLib.composeContactLive(res.prospect, 'en', {
    fetchFn: fetchFn, backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(calls, 0, 'must not call the backend without diagnosis+offer');
});

test('refreshContactDrafts refines only the drafts awaiting approval, once', async function () {
  var data = seeded();
  var awaiting = demoData.awaitingApproval(data);
  assert.strictEqual(awaiting.length, 1, 'seed has exactly 1 draft awaiting approval');
  var fetchFn = stubFetchOk('Hola Ana Pérez, vi que su web no ofrece reserva de citas en línea. ¿Le interesa una demo de 2 minutos?', 'gemini');
  var n = await consoleLib.refreshContactDrafts(data, 'es', null, {
    fetchFn: fetchFn, backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(n, 1);
  assert.strictEqual(fetchFn.calls.length, 1);
  assert.strictEqual(awaiting[0].contactMessage.via, 'gemini');
  assert.strictEqual(awaiting[0].contactApproved, false);
  // Second refresh: already refined live, no second call.
  var n2 = await consoleLib.refreshContactDrafts(data, 'es', null, {
    fetchFn: fetchFn, backendUrl: 'https://backend.example.com', timeoutMs: 5000,
  });
  assert.strictEqual(n2, 0);
  assert.strictEqual(fetchFn.calls.length, 1);
});

// ── Servidor: el borrador por reglas en inglés es todo inglés ──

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
        resolve({ status: res.statusCode, body: parsed });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('POST /api/contacto rules=true in English returns an all-English draft', async function () {
  var r = await request('POST', '/api/contacto', { prospect: qualifiedProspect(), lang: 'en', rules: true });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.via, 'rules');
  SPANISH_FRAGMENTS.forEach(function (frag) {
    assert.ok(r.body.text.indexOf(frag) === -1, 'rule draft embeds Spanish: ' + frag);
  });
  assert.ok(r.body.text.indexOf('The website mentions no benefits') !== -1);
});
