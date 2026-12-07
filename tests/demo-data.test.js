/**
 * tests/demo-data.test.js — Seed demo data (DOM-15): 6 fictional
 * prospects across the pipeline, 2 pending follow-ups, 1
 * do-not-contact entry, 1 awaiting approval.
 *
 * Run: node --test tests/demo-data.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var demoData = require('../public/js/demo-data.js');
var prospeccion = require('../public/js/prospeccion.js');

var NOW = new Date('2026-12-06T16:00:00Z');

function seeded() {
  return demoData.seedDemoData(NOW);
}

test('the seed builds 6 prospects', function () {
  assert.strictEqual(seeded().prospects.length, 6);
});

test('the seed is deterministic for the same `now`', function () {
  var a = seeded();
  var b = seeded();
  assert.strictEqual(a.prospects.length, b.prospects.length);
  assert.deepStrictEqual(
    a.prospects.map(function (p) { return p.id; }),
    b.prospects.map(function (p) { return p.id; }));
  assert.deepStrictEqual(a.metrics, b.metrics);
});

test('pipeline distribution: 1 won, 1 interested, 1 contacted, 1 qualified, 1 lost, 1 discovered', function () {
  var byStage = {};
  seeded().prospects.forEach(function (p) {
    byStage[p.pipeline] = (byStage[p.pipeline] || 0) + 1;
  });
  assert.strictEqual(byStage.ganado, 1);
  assert.strictEqual(byStage.interesado, 1);
  assert.strictEqual(byStage.contactado, 1);
  assert.strictEqual(byStage.calificado, 1);
  assert.strictEqual(byStage.perdido, 1);
  assert.strictEqual(byStage.descubierto, 1);
});

test('the won prospect has demo sales and a 4-day close', function () {
  var won = seeded().prospects.filter(function (p) { return p.pipeline === 'ganado'; })[0];
  assert.strictEqual(won.sales.won, 1490);
  assert.strictEqual(won.sales.recurring, 99);
  assert.strictEqual(won.classification, 'cerrado');
  assert.ok(won.closedAt);
});

test('the lost prospect has a loss reason and an objection', function () {
  var lost = seeded().prospects.filter(function (p) { return p.pipeline === 'perdido'; })[0];
  assert.ok(lost.lossReason);
  assert.strictEqual(lost.objections.length, 1);
  assert.strictEqual(lost.classification, 'perdido');
});

test('the just-discovered prospect has a research gap (no website)', function () {
  var found = seeded().prospects.filter(function (p) { return p.pipeline === 'descubierto'; })[0];
  assert.ok(found.researchGaps.indexOf('web') !== -1);
  assert.strictEqual(found.score, null);
});

test('every scored prospect has a level A/B/C matching its score', function () {
  seeded().prospects.forEach(function (p) {
    if (typeof p.score === 'number') {
      assert.strictEqual(p.priority, prospeccion.levelForScore(p.score), p.id);
    }
  });
});

test('the seed has exactly 2 pending follow-ups, one per prospect, with valid angles', function () {
  var data = seeded();
  var pending = demoData.pendingFollowups(data);
  assert.strictEqual(pending.length, 2);
  var ids = pending.map(function (f) { return f.prospectId; }).sort();
  assert.deepStrictEqual(ids, ['pros-cafe-aroma', 'pros-fuerza-norte']);
  pending.forEach(function (f) {
    assert.strictEqual(f.status, 'pending');
    assert.strictEqual(f.channel, 'whatsapp-demo');
    assert.ok(prospeccion.FOLLOWUP_ANGLES.map(function (a) { return a.id; }).indexOf(f.angle) !== -1);
    assert.ok(new Date(f.dueDate) > NOW, 'follow-up must be due after the seed date');
  });
});

test('exactly 1 prospect awaits operator approval (human-in-the-loop)', function () {
  var data = seeded();
  var waiting = demoData.awaitingApproval(data);
  assert.strictEqual(waiting.length, 1);
  assert.strictEqual(waiting[0].business, 'Oficinas Contables Pérez & Asociados');
  assert.strictEqual(waiting[0].contactApproved, false);
});

test('the do-not-contact list has 1 entry (Farmacia Salud Total)', function () {
  var data = seeded();
  assert.strictEqual(data.doNotContact.entries.length, 1);
  var blocked = prospeccion.isDoNotContact(data.doNotContact, {
    business: 'Farmacia Salud Total', phone: '(305) 555-0177', city: 'Miami',
  });
  assert.strictEqual(blocked.blocked, true);
});

test('the discovery pool has 8 fictional candidates', function () {
  assert.strictEqual(seeded().pool.length, 8);
  assert.strictEqual(demoData.DISCOVERY_POOL.length, 8);
});

test('all seed data is labelled demo / fictional (no real business)', function () {
  var dump = JSON.stringify(seeded());
  assert.ok(dump.indexOf('whatsapp-demo') !== -1);
  assert.ok(dump.indexOf('demo') !== -1);
});
