/**
 * tests/clasificacion.test.js — The 12 classification states (V1 step 8)
 * and reply classification in EN/ES.
 *
 * Run: node --test tests/clasificacion.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');

test('CLASSIFICATION_STATES has exactly the 12 V1 states', function () {
  assert.deepStrictEqual(prospeccion.classificationIds(), [
    'sin_contactar', 'contactado', 'respondio', 'interesado',
    'no_interesado', 'solicita_info', 'solicita_demo', 'solicita_precio',
    'negociacion', 'cerrado', 'perdido', 'seguimiento_futuro',
  ]);
});

test('every classification state has EN and ES labels', function () {
  prospeccion.CLASSIFICATION_STATES.forEach(function (s) {
    assert.ok(s.label.en, 'no EN label for ' + s.id);
    assert.ok(s.label.es, 'no ES label for ' + s.id);
  });
});

test('setClassification accepts a known state and rejects an unknown one', function () {
  var res = prospeccion.createProspect({
    business: 'X', city: 'Miami', country: 'Estados Unidos', niche: 'hotel', source: 'directorio',
  });
  var p = res.prospect;
  assert.strictEqual(prospeccion.setClassification(p, 'interesado').ok, true);
  assert.strictEqual(p.classification, 'interesado');
  assert.strictEqual(prospeccion.setClassification(p, 'inexistente').ok, false);
  assert.strictEqual(p.classification, 'interesado');
});

// ── classifyReply ──────────────────────────────────────────────

var CASES = [
  // [reply, expected state]
  ['Me interesa, ¿cuánto cuesta el plan?', 'solicita_precio'],
  ['How much does it cost?', 'solicita_precio'],
  ['Quiero una demostración', 'solicita_demo'],
  ['Show me how it works', 'solicita_demo'],
  ['¿Me pueden enviar más información?', 'solicita_info'],
  ['Tell me more about it', 'solicita_info'],
  ['Me interesa mucho', 'interesado'],
  ['Sounds good, I am interested', 'interesado'],
  ['No me interesa, gracias', 'no_interesado'],
  ['Not interested, thanks', 'no_interesado'],
  ['¿Pueden hacer un descuento?', 'negociacion'],
  ['Can you lower the price?', 'negociacion'],
  ['Acepto, empecemos', 'cerrado'],
  ['Deal, let us start', 'cerrado'],
  ['Cancela, no nos contacten más', 'perdido'],
  ['Leave us alone, remove me', 'perdido'],
  ['Háblame el próximo mes, ahora no puedo', 'seguimiento_futuro'],
  ['Call me in a few months, not now', 'seguimiento_futuro'],
  ['Hola, ¿quién es?', 'respondio'],
  ['Ok', 'respondio'],
];

CASES.forEach(function (pair) {
  test('classifyReply(' + JSON.stringify(pair[0]) + ') → ' + pair[1], function () {
    assert.strictEqual(prospeccion.classifyReply(pair[0]).state, pair[1]);
  });
});

test('«no me interesa» never classifies as interested (negatives win)', function () {
  assert.strictEqual(prospeccion.classifyReply('No me interesa para nada').state, 'no_interesado');
  assert.strictEqual(prospeccion.classifyReply('We are not interested').state, 'no_interesado');
});

test('«no ahora» never classifies as interested', function () {
  assert.strictEqual(prospeccion.classifyReply('No ahora, más adelante').state, 'seguimiento_futuro');
});

test('empty reply classifies as a generic reply', function () {
  assert.strictEqual(prospeccion.classifyReply('').state, 'respondio');
  assert.strictEqual(prospeccion.classifyReply('   ').state, 'respondio');
});

test('classification is accent-insensitive', function () {
  assert.strictEqual(prospeccion.classifyReply('¿Cuanto cuesta?').state, 'solicita_precio');
  assert.strictEqual(prospeccion.classifyReply('Quiero una demostracion').state, 'solicita_demo');
});
