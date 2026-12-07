/**
 * tests/microresultado.test.js — Diagnosis (step 3), offer selection
 * (step 5), micro-result (step 6) and contact composition (step 7)
 *
 * Run: node --test tests/microresultado.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');
var catalog = require('../public/js/catalog.js');

function makeProspect() {
  var res = prospeccion.createProspect({
    id: 'pros-test-mr', business: 'Café Demo', contact: 'Lucía Demo',
    phone: '(305) 555-0111', web: 'https://cafedemo.example.com',
    city: 'Miami', country: 'Estados Unidos', niche: 'restaurante',
    source: 'google-maps',
  });
  assert.ok(res.ok);
  return res.prospect;
}

function diagnose(p) {
  return prospeccion.diagnoseProspect(p, [
    { problem: 'El equipo no tiene cobertura dental', evidence: 'La web no menciona beneficios para sus 12 empleados', impact: 'Rotación', severity: 5, type: 'sin_cobertura' },
    { problem: 'No hay citas en línea', evidence: 'Su web no ofrece reserva en línea', impact: 'Primer contacto lento', severity: 3, type: 'sin_citas' },
  ]);
}

test('diagnoseProspect keeps problems with evidence and rejects the rest', function () {
  var p = makeProspect();
  var d = prospeccion.diagnoseProspect(p, [
    { problem: 'Problema con evidencia', evidence: 'Visible en la web', severity: 4, type: 'general' },
    { problem: 'Suposición sin evidencia', severity: 5, type: 'general' },
    { evidence: 'Evidencia sin problema', severity: 2 },
  ]);
  assert.strictEqual(d.problems.length, 1);
  assert.strictEqual(d.rejectedWithoutEvidence, 2);
  assert.strictEqual(p.diagnosis.problems[0].problem, 'Problema con evidencia');
});

test('diagnosis severity is clamped to 1–5', function () {
  var p = makeProspect();
  var d = prospeccion.diagnoseProspect(p, [
    { problem: 'A', evidence: 'E', severity: 99, type: 'general' },
    { problem: 'B', evidence: 'E', severity: -3, type: 'general' },
  ]);
  assert.strictEqual(d.problems[0].severity, 5);
  assert.strictEqual(d.problems[1].severity, 1);
});

test('investigateProspect reports gaps, never invents a missing field', function () {
  var p = makeProspect();
  delete p.web;
  var inv = prospeccion.investigateProspect(p);
  assert.ok(inv.gaps.indexOf('web') !== -1);
  assert.strictEqual(p.web, undefined);
});

test('selectOffer picks the service for the highest-severity problem', function () {
  var p = makeProspect();
  diagnose(p);
  var sel = prospeccion.selectOffer(p, catalog);
  assert.strictEqual(sel.ok, true);
  assert.strictEqual(sel.offer.serviceId, 'plan-corporativo'); // sin_cobertura wins (severity 5)
  assert.strictEqual(sel.offer.problemType, 'sin_cobertura');
  assert.ok(sel.offer.rationale.es.indexOf('cobertura') !== -1);
});

test('selectOffer refuses without a diagnosis', function () {
  var p = makeProspect();
  assert.strictEqual(prospeccion.selectOffer(p, catalog).ok, false);
});

test('buildMicroResult math: 120 searches × 35% missed × US$120 = 42 / US$5040', function () {
  var p = makeProspect();
  var micro = prospeccion.buildMicroResult(p, catalog, { monthlySearches: 120, noAnswerRate: 0.35 });
  assert.strictEqual(micro.missedPerMonth, 42);
  assert.strictEqual(micro.monthlyLossUSD, 5040);
  assert.strictEqual(micro.conversionValueUSD, 120);
  assert.strictEqual(micro.estimateLabel.en, 'Demo estimate');
  assert.strictEqual(micro.estimateLabel.es, 'Estimación de demo');
});

test('buildMicroResult with no signals → 0 missed, 0 loss', function () {
  var p = makeProspect();
  var micro = prospeccion.buildMicroResult(p, catalog, {});
  assert.strictEqual(micro.missedPerMonth, 0);
  assert.strictEqual(micro.monthlyLossUSD, 0);
});

test('composeContact needs diagnosis (step 3) and an offer (step 5)', function () {
  var p = makeProspect();
  assert.strictEqual(prospeccion.composeContact(p, 'es').ok, false);
  diagnose(p);
  assert.strictEqual(prospeccion.composeContact(p, 'es').ok, false); // no offer yet
});

test('composeContact (ES) contains observation + problem + value + micro-result + CTA', function () {
  var p = makeProspect();
  diagnose(p);
  prospeccion.selectOffer(p, catalog);
  prospeccion.buildMicroResult(p, catalog, { monthlySearches: 120, noAnswerRate: 0.35 });
  var res = prospeccion.composeContact(p, 'es');
  assert.strictEqual(res.ok, true);
  assert.ok(res.message.text.indexOf('La web no menciona beneficios') !== -1, 'observation missing');
  assert.ok(res.message.text.indexOf('cobertura dental') !== -1, 'problem missing');
  assert.ok(res.message.text.indexOf('42') !== -1, 'micro-result missing');
  assert.ok(res.message.text.indexOf('5040') !== -1, 'micro-result value missing');
  assert.ok(res.message.text.indexOf('¿Te interesa') !== -1, 'CTA missing');
  assert.strictEqual(res.message.channel, 'whatsapp-demo');
  assert.ok(res.message.demoLabel.indexOf('simulado') !== -1);
});

test('composeContact (EN) is in English and labels the demo channel', function () {
  var p = makeProspect();
  diagnose(p);
  prospeccion.selectOffer(p, catalog);
  prospeccion.buildMicroResult(p, catalog, { monthlySearches: 100, noAnswerRate: 0.5 });
  var res = prospeccion.composeContact(p, 'en');
  assert.strictEqual(res.ok, true);
  assert.ok(res.message.text.indexOf('Hi Lucía Demo') !== -1);
  assert.ok(res.message.text.indexOf('demo estimate') !== -1);
  assert.strictEqual(res.message.lang, 'en');
});

test('sendContact requires operator approval first (human-in-the-loop gate)', function () {
  var p = makeProspect();
  diagnose(p);
  prospeccion.selectOffer(p, catalog);
  prospeccion.composeContact(p, 'es');
  prospeccion.movePipeline(p, 'calificado');
  var denied = prospeccion.sendContact(p);
  assert.strictEqual(denied.ok, false);
  assert.ok(denied.error.indexOf('approval') !== -1);
  assert.strictEqual(p.pipeline, 'calificado'); // still qualified, not contacted
  prospeccion.approveContact(p);
  var sent = prospeccion.sendContact(p);
  assert.strictEqual(sent.ok, true);
  assert.strictEqual(p.pipeline, 'contactado');
  assert.strictEqual(p.classification, 'contactado');
  assert.ok(p.contactMessage.sentAt);
});

test('sendContact refuses without a composed message', function () {
  var p = makeProspect();
  prospeccion.approveContact(p);
  assert.strictEqual(prospeccion.sendContact(p).ok, false);
});
