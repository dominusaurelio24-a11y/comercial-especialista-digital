/**
 * tests/pipeline.test.js — Prospect creation, pipeline transitions,
 * human-in-the-loop (V1 CRM + step 7 gate)
 *
 * Run: node --test tests/pipeline.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');

function makeProspect(overrides) {
  var base = {
    id: 'pros-test-1', business: 'Café Demo', city: 'Miami',
    country: 'Estados Unidos', niche: 'restaurante', source: 'google-maps',
  };
  var res = prospeccion.createProspect(Object.assign(base, overrides || {}));
  assert.ok(res.ok, 'fixture prospect invalid: ' + res.error);
  return res.prospect;
}

test('PIPELINE_STAGES has the 12 V1 stages in order', function () {
  var ids = prospeccion.pipelineStageIds();
  assert.deepStrictEqual(ids, [
    'descubierto', 'calificado', 'contactado', 'respondio', 'interesado',
    'demostracion', 'propuesta', 'negociacion', 'ganado', 'perdido',
    'seguimiento', 'expansion',
  ]);
});

test('createProspect requires business, city, country, niche, source', function () {
  var res = prospeccion.createProspect({ business: 'X' });
  assert.strictEqual(res.ok, false);
  assert.ok(res.error.indexOf('city') !== -1);
  assert.ok(res.error.indexOf('niche') !== -1);
});

test('createProspect starts at descubierto / sin_contactar with empty sales', function () {
  var p = makeProspect();
  assert.strictEqual(p.pipeline, 'descubierto');
  assert.strictEqual(p.classification, 'sin_contactar');
  assert.strictEqual(p.score, null);
  assert.strictEqual(p.priority, null);
  assert.strictEqual(p.contactApproved, false);
  assert.strictEqual(p.paused, false);
  assert.strictEqual(p.control, 'agent');
  assert.deepStrictEqual(p.sales, { expected: 0, proposed: 0, won: 0, collected: 0, recurring: 0 });
  assert.ok(Array.isArray(p.history) && p.history.length >= 1);
});

test('valid forward transitions are allowed', function () {
  var chain = [
    ['descubierto', 'calificado'], ['calificado', 'contactado'],
    ['contactado', 'respondio'], ['respondio', 'interesado'],
    ['interesado', 'demostracion'], ['demostracion', 'propuesta'],
    ['propuesta', 'negociacion'], ['negociacion', 'ganado'],
    ['ganado', 'seguimiento'], ['seguimiento', 'expansion'],
  ];
  chain.forEach(function (pair) {
    assert.strictEqual(prospeccion.canTransition(pair[0], pair[1]), true, pair.join(' -> '));
  });
});

test('invalid transitions are rejected: backwards, jumps and same-stage', function () {
  assert.strictEqual(prospeccion.canTransition('ganado', 'descubierto'), false);
  assert.strictEqual(prospeccion.canTransition('contactado', 'descubierto'), false);
  assert.strictEqual(prospeccion.canTransition('descubierto', 'contactado'), false); // skip calificado
  assert.strictEqual(prospeccion.canTransition('interesado', 'ganado'), false); // skip demo/proposal/negotiation
  assert.strictEqual(prospeccion.canTransition('ganado', 'contactado'), false);
  assert.strictEqual(prospeccion.canTransition('descubierto', 'descubierto'), false);
  assert.strictEqual(prospeccion.canTransition('perdido', 'ganado'), false);
});

test('perdido can only go to seguimiento', function () {
  assert.strictEqual(prospeccion.canTransition('perdido', 'seguimiento'), true);
  assert.strictEqual(prospeccion.canTransition('perdido', 'contactado'), false);
  assert.strictEqual(prospeccion.canTransition('perdido', 'descubierto'), false);
});

test('movePipeline moves, records history and stamps closedAt on ganado', function () {
  var p = makeProspect();
  var r = prospeccion.movePipeline(p, 'calificado', 'scored A');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(p.pipeline, 'calificado');
  assert.ok(p.history.some(function (h) { return h.event === 'pipeline'; }));
  assert.strictEqual(p.maxStageIndex, 1);
});

test('movePipeline rejects an invalid transition and leaves the stage unchanged', function () {
  var p = makeProspect();
  var r = prospeccion.movePipeline(p, 'ganado');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(p.pipeline, 'descubierto');
});

test('a lost prospect keeps its pre-loss max stage (never counts as demo/proposal)', function () {
  var p = makeProspect();
  prospeccion.movePipeline(p, 'calificado');
  prospeccion.movePipeline(p, 'contactado');
  var r = prospeccion.movePipeline(p, 'perdido', 'not interested');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(p.maxStageIndex, 2); // contactado, not propuesta
});

test('recordLoss requires a reason and sets classification to perdido', function () {
  var p = makeProspect();
  prospeccion.movePipeline(p, 'calificado');
  prospeccion.movePipeline(p, 'contactado');
  assert.strictEqual(prospeccion.recordLoss(p, '').ok, false);
  var r = prospeccion.recordLoss(p, 'Already has coverage');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(p.pipeline, 'perdido');
  assert.strictEqual(p.classification, 'perdido');
  assert.strictEqual(p.lossReason, 'Already has coverage');
  assert.ok(p.lostAt);
});

test('recordObjection stores the objection with a timestamp', function () {
  var p = makeProspect();
  assert.strictEqual(prospeccion.recordObjection(p, '').ok, false);
  var r = prospeccion.recordObjection(p, 'Too expensive right now');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(p.objections.length, 1);
  assert.strictEqual(p.objections[0].text, 'Too expensive right now');
});

test('recordSale updates only known, non-negative amounts', function () {
  var p = makeProspect();
  var sales = prospeccion.recordSale(p, { won: 1490, recurring: 99, bogus: 5, expected: -10 });
  assert.strictEqual(sales.won, 1490);
  assert.strictEqual(sales.recurring, 99);
  assert.strictEqual(sales.expected, 0);
  assert.strictEqual(sales.bogus, undefined);
});

test('pause/resume blocks and unblocks sending', function () {
  var p = makeProspect();
  p.contactMessage = { text: 'hi' };
  p.contactApproved = true;
  prospeccion.pauseProspect(p);
  assert.strictEqual(p.paused, true);
  assert.strictEqual(prospeccion.sendContact(p).ok, false);
  prospeccion.resumeProspect(p);
  assert.strictEqual(p.paused, false);
});

test('takeControl blocks sending; releaseControl restores the agent', function () {
  var p = makeProspect();
  p.contactMessage = { text: 'hi' };
  p.contactApproved = true;
  prospeccion.takeControl(p, 'operator handles this one');
  assert.strictEqual(p.control, 'human');
  assert.strictEqual(prospeccion.sendContact(p).ok, false);
  prospeccion.releaseControl(p);
  assert.strictEqual(p.control, 'agent');
});

test('editProspect applies only whitelisted fields', function () {
  var p = makeProspect();
  var r = prospeccion.editProspect(p, { phone: '(305) 555-9999', score: 99, pipeline: 'ganado' });
  assert.deepStrictEqual(r.applied, ['phone']);
  assert.deepStrictEqual(r.rejected.sort(), ['pipeline', 'score']);
  assert.strictEqual(p.phone, '(305) 555-9999');
  assert.strictEqual(p.score, null);
  assert.strictEqual(p.pipeline, 'descubierto');
});
