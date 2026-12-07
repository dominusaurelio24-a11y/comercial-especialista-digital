/**
 * tests/seguimiento.test.js — Follow-up (V1 step 9): next business day,
 * a different angle every time, never the same message twice.
 *
 * Run: node --test tests/seguimiento.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');
var catalog = require('../public/js/catalog.js');

function qualifiedProspect() {
  var res = prospeccion.createProspect({
    id: 'pros-test-fu', business: 'Café Demo', contact: 'Lucía Demo',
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

test('FOLLOWUP_ANGLES has 4 different angles', function () {
  assert.deepStrictEqual(
    prospeccion.FOLLOWUP_ANGLES.map(function (a) { return a.id; }),
    ['dato-nuevo', 'ejemplo', 'pregunta', 'ultimo-toque']);
});

test('nextBusinessDay skips Sunday (closed day)', function () {
  // Saturday 2026-12-05 → Monday 2026-12-07 (not Sunday 06)
  var sat = new Date('2026-12-05T10:00:00Z');
  var next = prospeccion.nextBusinessDay(sat);
  assert.strictEqual(next.getDay(), 1); // Monday
  assert.strictEqual(next.getDate(), 7);
  assert.strictEqual(next.getHours(), 9);
});

test('nextBusinessDay from a weekday lands on the next day at 9:00', function () {
  var mon = new Date('2026-12-07T10:00:00Z');
  var next = prospeccion.nextBusinessDay(mon);
  assert.strictEqual(next.getDate(), 8);
  assert.strictEqual(next.getHours(), 9);
  assert.strictEqual(next.getMinutes(), 0);
});

test('createFollowup #1 uses angle dato-nuevo and is due the next business day', function () {
  var p = qualifiedProspect();
  var fu = prospeccion.createFollowup(p, new Date('2026-12-05T10:00:00Z')); // Saturday
  assert.strictEqual(fu.attempt, 1);
  assert.strictEqual(fu.angle, 'dato-nuevo');
  assert.strictEqual(fu.status, 'pending');
  assert.strictEqual(fu.channel, 'whatsapp-demo');
  assert.strictEqual(new Date(fu.dueDate).getDay(), 1); // Monday
  assert.strictEqual(p.followupAttempts, 1);
  assert.strictEqual(p.nextAction, 'seguimiento-1');
});

test('follow-up attempts rotate angles: 1 dato-nuevo, 2 ejemplo, 3 pregunta, 4 ultimo-toque', function () {
  var p = qualifiedProspect();
  var angles = [];
  for (var i = 0; i < 4; i++) {
    angles.push(prospeccion.createFollowup(p, new Date('2026-12-05T10:00:00Z')).angle);
  }
  assert.deepStrictEqual(angles, ['dato-nuevo', 'ejemplo', 'pregunta', 'ultimo-toque']);
});

test('the 5th attempt cycles back to dato-nuevo with a fresh message', function () {
  var p = qualifiedProspect();
  var msgs = [];
  for (var i = 0; i < 5; i++) {
    var fu = prospeccion.createFollowup(p, new Date('2026-12-05T10:00:00Z'));
    msgs.push(fu.message);
  }
  assert.strictEqual(prospeccion.followupAngleFor(5).id, 'dato-nuevo');
  assert.notStrictEqual(msgs[0], msgs[4]); // same angle, but the attempt differs — never identical
});

test('no two consecutive follow-up messages are identical', function () {
  var p = qualifiedProspect();
  var prev = null;
  for (var i = 0; i < 8; i++) {
    var fu = prospeccion.createFollowup(p, new Date('2026-12-05T10:00:00Z'));
    assert.notStrictEqual(fu.message, prev, 'attempt ' + fu.attempt + ' repeats the previous message');
    prev = fu.message;
  }
});

test('followupMessage is in the requested language', function () {
  var p = qualifiedProspect();
  var es = prospeccion.followupMessage(p, 1, 'es');
  var en = prospeccion.followupMessage(p, 1, 'en');
  assert.ok(es.text.indexOf('Hola Lucía Demo') !== -1);
  assert.ok(en.text.indexOf('Hi Lucía Demo') !== -1);
  assert.strictEqual(es.lang, 'es');
  assert.strictEqual(en.lang, 'en');
});

test('markFollowupDone flips status to done and records history', function () {
  var p = qualifiedProspect();
  var fu = prospeccion.createFollowup(p, new Date('2026-12-05T10:00:00Z'));
  var done = prospeccion.markFollowupDone(fu, p);
  assert.strictEqual(done.status, 'done');
  assert.ok(p.history.some(function (h) { return h.detail.indexOf('done') !== -1; }));
});

test('follow-up message mentions the selected offer', function () {
  var p = qualifiedProspect();
  var fu = prospeccion.createFollowup(p, new Date('2026-12-05T10:00:00Z'));
  assert.ok(fu.message.indexOf('Plan Dental Corporativo') !== -1);
});
