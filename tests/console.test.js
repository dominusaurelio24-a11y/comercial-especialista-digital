/**
 * tests/console.test.js — Console rendering helpers (pure, DOM-free)
 *
 * Run: node --test tests/console.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var consoleLib = require('../public/js/console.js');
var demoData = require('../public/js/demo-data.js');
var prospeccion = require('../public/js/prospeccion.js');

var NOW = new Date('2026-12-06T16:00:00Z');

function seeded() {
  return demoData.seedDemoData(NOW);
}

test('renderSteps lists all 11 V1 steps in order', function () {
  var html = consoleLib.renderSteps(seeded(), 'es');
  prospeccion.FLOW_STEPS.forEach(function (step, i) {
    assert.ok(html.indexOf(step.label.es) !== -1, 'missing step ' + step.id);
    assert.ok(html.indexOf('>' + (i + 1) + '<') !== -1, 'missing number ' + (i + 1));
  });
});

test('renderSteps in English shows the English labels', function () {
  var html = consoleLib.renderSteps(seeded(), 'en');
  assert.ok(html.indexOf('Discovery') !== -1);
  assert.ok(html.indexOf('Prioritisation') !== -1);
  assert.ok(html.indexOf('Follow-up') !== -1);
});

test('renderMetrics shows every V1 metric', function () {
  var html = consoleLib.renderMetrics(seeded().metrics, 'es');
  ['Descubiertos', 'Calificados', 'Contactos', 'Respuestas', 'Interesados',
   'Demos', 'Propuestas', 'Ventas', 'Ingresos', 'Ticket promedio',
   'Tasa de respuesta', 'Tasa de demo', 'Tasa de cierre',
   'Tiempo medio de cierre'].forEach(function (label) {
    assert.ok(html.indexOf(label) !== -1, 'missing metric label ' + label);
  });
  assert.ok(html.indexOf('>6<') !== -1, 'discovered count 6 missing');
  assert.ok(html.indexOf('>1490<') !== -1, 'revenue 1490 missing');
});

test('renderProspectCard shows the full CRM ficha', function () {
  var p = seeded().prospects[0]; // Café Aroma
  var html = consoleLib.renderProspectCard(p, 'es');
  ['pros-cafe-aroma', 'Café Aroma Coral Gables', 'Lucía Méndez', '(305) 555-0111',
   'cafearoma-demo.example.com', 'maps.example.com/cafearoma', 'Coral Gables',
   'Estados Unidos', 'restaurante', 'google-maps', '85 (A)', 'Interesado',
   'Plan Dental Corporativo', 'Estimación de demo', 'Historial'].forEach(function (piece) {
    assert.ok(html.indexOf(piece) !== -1, 'card missing: ' + piece);
  });
  assert.ok(html.indexOf('demo</span>') !== -1, 'demo tag missing');
});

test('renderProspectCard escapes HTML in prospect fields', function () {
  var res = prospeccion.createProspect({
    business: '<script>alert(1)</script>', city: 'Miami',
    country: 'Estados Unidos', niche: 'hotel', source: 'directorio',
  });
  var html = consoleLib.renderProspectCard(res.prospect, 'en');
  assert.ok(html.indexOf('<script>') === -1);
  assert.ok(html.indexOf('&lt;script&gt;') !== -1);
});

test('renderCrm renders one card per prospect', function () {
  var html = consoleLib.renderCrm(seeded(), 'en');
  assert.strictEqual((html.match(/class="prospect"/g) || []).length, 6);
});

test('renderFollowups lists pending follow-ups with angle and message', function () {
  var html = consoleLib.renderFollowups(seeded(), 'es');
  assert.ok(html.indexOf('pros-fuerza-norte') !== -1);
  assert.ok(html.indexOf('pros-cafe-aroma') !== -1);
  assert.ok(html.indexOf('dato-nuevo') !== -1);
});

test('renderApprovalQueue shows the unapproved contact message', function () {
  var html = consoleLib.renderApprovalQueue(seeded(), 'es');
  assert.ok(html.indexOf('Oficinas Contables Pérez') !== -1); // '&' is HTML-escaped in the card
  assert.ok(html.indexOf('data-approve="pros-perez"') !== -1);
  assert.ok(html.indexOf('Aprobar y enviar') !== -1);
});

test('renderDoNotContact lists the blocked business', function () {
  var html = consoleLib.renderDoNotContact(seeded(), 'es');
  assert.ok(html.indexOf('Farmacia Salud Total') !== -1);
});

test('renderLearning shows one row per niche', function () {
  var html = consoleLib.renderLearning(seeded(), 'es');
  assert.ok(html.indexOf('restaurante') !== -1);
  assert.ok(html.indexOf('plan-corporativo') !== -1);
  assert.strictEqual((html.match(/<tr>/g) || []).length, 7); // header + 6 niches
});

test('stageLabel and classificationLabel translate stages', function () {
  assert.strictEqual(consoleLib.stageLabel('ganado', 'es'), 'Ganado');
  assert.strictEqual(consoleLib.stageLabel('ganado', 'en'), 'Won');
  assert.strictEqual(consoleLib.classificationLabel('solicita_precio', 'es'), 'Solicita precio');
  assert.strictEqual(consoleLib.classificationLabel('solicita_precio', 'en'), 'Asks for a price');
});
