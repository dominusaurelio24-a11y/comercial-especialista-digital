/**
 * tests/scoring.test.js — Scoring, 10 factors, levels A/B/C/D (V1 step 4)
 *
 * Run: node --test tests/scoring.test.js  (or node tests/scoring.test.js)
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');

var ALL_TEN = {
  intensidad: 10, evidencia: 10, valor: 10, urgencia: 10, capacidad: 10,
  facilidad_demo: 10, facilidad_entrega: 10, compatibilidad: 10,
  recurrencia: 10, expansion: 10,
};
var ALL_ZERO = {
  intensidad: 0, evidencia: 0, valor: 0, urgencia: 0, capacidad: 0,
  facilidad_demo: 0, facilidad_entrega: 0, compatibilidad: 0,
  recurrencia: 0, expansion: 0,
};

test('SCORING_FACTORS has exactly the 10 V1 factors', function () {
  assert.strictEqual(prospeccion.SCORING_FACTORS.length, 10);
  var ids = prospeccion.SCORING_FACTORS.map(function (f) { return f.id; });
  ['intensidad', 'evidencia', 'valor', 'urgencia', 'capacidad',
   'facilidad_demo', 'facilidad_entrega', 'compatibilidad',
   'recurrencia', 'expansion'].forEach(function (id) {
    assert.ok(ids.indexOf(id) !== -1, 'missing factor ' + id);
  });
});

test('the 10 weights sum to 100', function () {
  var sum = prospeccion.SCORING_FACTORS.reduce(function (a, f) { return a + f.weight; }, 0);
  assert.strictEqual(sum, 100);
});

test('every factor has EN and ES labels', function () {
  prospeccion.SCORING_FACTORS.forEach(function (f) {
    assert.ok(f.label.en, 'no EN label for ' + f.id);
    assert.ok(f.label.es, 'no ES label for ' + f.id);
  });
});

test('all factors at 10 → score 100, level A', function () {
  var r = prospeccion.scoreProspect(ALL_TEN);
  assert.strictEqual(r.score, 100);
  assert.strictEqual(r.level, 'A');
  assert.deepStrictEqual(r.missingFactors, []);
});

test('all factors at 0 → score 0, level D (discarded)', function () {
  var r = prospeccion.scoreProspect(ALL_ZERO);
  assert.strictEqual(r.score, 0);
  assert.strictEqual(r.level, 'D');
});

test('level boundaries: 80 → A, 79 → B, 60 → B, 59 → C, 40 → C, 39 → D', function () {
  assert.strictEqual(prospeccion.levelForScore(100), 'A');
  assert.strictEqual(prospeccion.levelForScore(80), 'A');
  assert.strictEqual(prospeccion.levelForScore(79), 'B');
  assert.strictEqual(prospeccion.levelForScore(60), 'B');
  assert.strictEqual(prospeccion.levelForScore(59), 'C');
  assert.strictEqual(prospeccion.levelForScore(40), 'C');
  assert.strictEqual(prospeccion.levelForScore(39), 'D');
  assert.strictEqual(prospeccion.levelForScore(0), 'D');
});

test('weighted math: only intensidad at 10 → 15 points', function () {
  var f = Object.assign({}, ALL_ZERO, { intensidad: 10 });
  assert.strictEqual(prospeccion.scoreProspect(f).score, 15);
});

test('weighted math: only expansion at 10 → 7 points', function () {
  var f = Object.assign({}, ALL_ZERO, { expansion: 10 });
  assert.strictEqual(prospeccion.scoreProspect(f).score, 7);
});

test('seed P1 factors → 85, level A', function () {
  var r = prospeccion.scoreProspect({
    intensidad: 9, evidencia: 9, valor: 8, urgencia: 8, capacidad: 9,
    facilidad_demo: 8, facilidad_entrega: 8, compatibilidad: 9,
    recurrencia: 9, expansion: 7,
  });
  assert.strictEqual(r.score, 85);
  assert.strictEqual(r.level, 'A');
});

test('seed P5 factors → 46, level C', function () {
  var r = prospeccion.scoreProspect({
    intensidad: 5, evidencia: 5, valor: 4, urgencia: 4, capacidad: 5,
    facilidad_demo: 5, facilidad_entrega: 5, compatibilidad: 5,
    recurrencia: 4, expansion: 4,
  });
  assert.strictEqual(r.score, 46);
  assert.strictEqual(r.level, 'C');
});

test('missing factors count as 0 and are listed, never silent', function () {
  var r = prospeccion.scoreProspect({ intensidad: 10 });
  assert.strictEqual(r.score, 15);
  assert.strictEqual(r.missingFactors.length, 9);
  assert.ok(r.missingFactors.indexOf('evidencia') !== -1);
});

test('out-of-range factor values are clamped to 0–10', function () {
  var r = prospeccion.scoreProspect(Object.assign({}, ALL_ZERO, { intensidad: 99, valor: -5 }));
  assert.strictEqual(r.score, 15); // intensidad clamped to 10, valor clamped to 0
  var detail = r.detail.filter(function (d) { return d.factor === 'intensidad'; })[0];
  assert.strictEqual(detail.value, 10);
});

test('score detail lists all 10 factors with weighted values', function () {
  var r = prospeccion.scoreProspect(ALL_TEN);
  assert.strictEqual(r.detail.length, 10);
  r.detail.forEach(function (d) {
    assert.strictEqual(d.weighted, d.value * d.weight);
  });
});
