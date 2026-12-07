/**
 * tests/metricas.test.js — V1 metrics panel and learning by niche
 *
 * Run: node --test tests/metricas.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');
var demoData = require('../public/js/demo-data.js');

function seeded() {
  return demoData.seedDemoData(new Date('2026-12-06T16:00:00Z'));
}

test('seed metrics: 6 discovered, 5 qualified, 4 contacts, 3 replies', function () {
  var m = seeded().metrics;
  assert.strictEqual(m.descubiertos, 6);
  assert.strictEqual(m.calificados, 5);
  assert.strictEqual(m.contactos, 4);
  assert.strictEqual(m.respuestas, 3);
});

test('seed metrics: funnel — 2 interested, 1 demo, 1 proposal, 1 sale', function () {
  var m = seeded().metrics;
  assert.strictEqual(m.interesados, 2);
  assert.strictEqual(m.demos, 1);
  assert.strictEqual(m.propuestas, 1);
  assert.strictEqual(m.ventas, 1);
});

test('seed metrics: revenue US$1490, average ticket US$1490', function () {
  var m = seeded().metrics;
  assert.strictEqual(m.ingresos, 1490);
  assert.strictEqual(m.ticketPromedio, 1490);
});

test('seed metrics: reply rate 75%, demo rate 33.3%, close rate 100%', function () {
  var m = seeded().metrics;
  assert.strictEqual(m.tasaRespuesta, 75);
  assert.strictEqual(m.tasaDemo, 33.3);
  assert.strictEqual(m.tasaCierre, 100);
});

test('seed metrics: average days to close is 4', function () {
  assert.strictEqual(seeded().metrics.tiempoMedioCierreDias, 4);
});

test('a lost prospect does NOT count as demo/proposal in the funnel', function () {
  var m = seeded().metrics;
  // The lost taller reached only «contactado»; if it counted as
  // demo/proposal, demos would be 2 and propuestas 2.
  assert.strictEqual(m.demos, 1);
  assert.strictEqual(m.propuestas, 1);
});

test('empty list → all zeros, rates 0, average close null', function () {
  var m = prospeccion.computeMetrics([]);
  assert.strictEqual(m.descubiertos, 0);
  assert.strictEqual(m.ventas, 0);
  assert.strictEqual(m.ingresos, 0);
  assert.strictEqual(m.ticketPromedio, 0);
  assert.strictEqual(m.tasaRespuesta, 0);
  assert.strictEqual(m.tasaDemo, 0);
  assert.strictEqual(m.tasaCierre, 0);
  assert.strictEqual(m.tiempoMedioCierreDias, null);
});

test('rates are 0 (not NaN) when the denominator is 0', function () {
  var res = prospeccion.createProspect({
    business: 'X', city: 'Miami', country: 'Estados Unidos', niche: 'hotel', source: 'directorio',
  });
  var m = prospeccion.computeMetrics([res.prospect]);
  assert.strictEqual(m.tasaRespuesta, 0);
  assert.ok(!isNaN(m.tasaRespuesta));
});

test('patternsByNiche: one row per niche with rates and average score', function () {
  var patterns = seeded().patterns;
  assert.strictEqual(patterns.length, 6); // 6 niches, 1 prospect each
  var rest = patterns.filter(function (p) { return p.niche === 'restaurante'; })[0];
  assert.strictEqual(rest.total, 1);
  assert.strictEqual(rest.tasaRespuesta, 100);
  assert.strictEqual(rest.tasaInteres, 100);
  assert.strictEqual(rest.scorePromedio, 85);
  assert.strictEqual(rest.ofertaMasElegida, 'plan-corporativo');
  var hotel = patterns.filter(function (p) { return p.niche === 'hotel'; })[0];
  assert.strictEqual(hotel.scorePromedio, null); // never scored
  assert.strictEqual(hotel.ofertaMasElegida, null);
});

test('patternsByNiche on an empty list returns an empty array', function () {
  assert.deepStrictEqual(prospeccion.patternsByNiche([]), []);
});
