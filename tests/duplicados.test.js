/**
 * tests/duplicados.test.js — Duplicate detection and do-not-contact list
 *
 * Run: node --test tests/duplicados.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var prospeccion = require('../public/js/prospeccion.js');

function prospect(overrides) {
  var base = {
    business: 'Café Aroma Coral Gables', contact: 'Lucía Méndez',
    phone: '(305) 555-0111', whatsapp: '(305) 555-0111',
    web: 'https://cafearoma-demo.example.com', city: 'Coral Gables',
    country: 'Estados Unidos', niche: 'restaurante', source: 'google-maps',
  };
  return Object.assign(base, overrides || {});
}

test('normalizePhone strips formatting and the US country code', function () {
  assert.strictEqual(prospeccion.normalizePhone('(305) 555-0111'), '3055550111');
  assert.strictEqual(prospeccion.normalizePhone('+1 305-555-0111'), '3055550111');
  assert.strictEqual(prospeccion.normalizePhone('3055550111'), '3055550111');
});

test('normalizeWeb strips protocol, www and trailing slash', function () {
  assert.strictEqual(prospeccion.normalizeWeb('https://www.cafearoma-demo.example.com/'), 'cafearoma-demo.example.com');
  assert.strictEqual(prospeccion.normalizeWeb('http://cafearoma-demo.example.com'), 'cafearoma-demo.example.com');
});

test('same phone, different formatting → duplicate (phone)', function () {
  var list = [prospect()];
  var dup = prospeccion.findDuplicate(list, prospect({ phone: '+1 (305) 555-0111', web: 'https://other.example.com', business: 'Other Name' }));
  assert.strictEqual(dup.duplicate, true);
  assert.strictEqual(dup.reason, 'phone');
});

test('same website, different protocol → duplicate (web)', function () {
  var list = [prospect()];
  var dup = prospeccion.findDuplicate(list, prospect({ phone: '(305) 555-9999', web: 'http://www.cafearoma-demo.example.com/' }));
  assert.strictEqual(dup.duplicate, true);
  assert.strictEqual(dup.reason, 'web');
});

test('same business name + city, different phone/web → duplicate (name+city)', function () {
  var list = [prospect()];
  var dup = prospeccion.findDuplicate(list, prospect({
    phone: '(305) 555-9999', web: 'https://other.example.com',
    business: 'Cafe Aroma Coral Gables', // no accent, same name
  }));
  assert.strictEqual(dup.duplicate, true);
  assert.strictEqual(dup.reason, 'name+city');
});

test('same name in a different city is NOT a duplicate', function () {
  var list = [prospect()];
  var dup = prospeccion.findDuplicate(list, prospect({
    phone: '(305) 555-9999', web: 'https://other.example.com', city: 'Hialeah',
  }));
  assert.strictEqual(dup.duplicate, false);
  assert.strictEqual(dup.match, null);
});

test('a genuinely different business is not a duplicate', function () {
  var list = [prospect()];
  var dup = prospeccion.findDuplicate(list, prospect({
    business: 'Gimnasio Fuerza Norte', phone: '(305) 555-0122',
    web: 'https://fuerzanorte-demo.example.com', city: 'Miami', niche: 'gimnasio',
  }));
  assert.strictEqual(dup.duplicate, false);
});

test('empty list → no duplicate', function () {
  assert.strictEqual(prospeccion.findDuplicate([], prospect()).duplicate, false);
});

test('do-not-contact blocks by phone', function () {
  var list = prospeccion.createDoNotContactList();
  prospeccion.addDoNotContact(list, prospect(), 'Asked never to be contacted');
  var check = prospeccion.isDoNotContact(list, prospect({ business: 'Other', web: 'https://other.example.com' }));
  assert.strictEqual(check.blocked, true);
  assert.strictEqual(check.match, 'phone');
  assert.strictEqual(check.reason, 'Asked never to be contacted');
});

test('do-not-contact blocks by web and by name+city', function () {
  var list = prospeccion.createDoNotContactList();
  prospeccion.addDoNotContact(list, { business: 'Farmacia Salud Total', web: 'https://saludtotal-demo.example.com', city: 'Miami' }, 'demo');
  assert.strictEqual(prospeccion.isDoNotContact(list, { business: 'X', web: 'https://saludtotal-demo.example.com', city: 'Kendall' }).blocked, true);
  assert.strictEqual(prospeccion.isDoNotContact(list, { business: 'Farmacia Salud Total', city: 'Miami' }).blocked, true);
});

test('do-not-contact does not block unrelated businesses', function () {
  var list = prospeccion.createDoNotContactList();
  prospeccion.addDoNotContact(list, prospect(), 'demo');
  var check = prospeccion.isDoNotContact(list, prospect({
    business: 'Other', phone: '(305) 555-9999', web: 'https://other.example.com', city: 'Hialeah',
  }));
  assert.strictEqual(check.blocked, false);
});

test('discoverCandidates filters by niche/city and excludes duplicates + do-not-contact', function () {
  var pool = [
    prospect({ business: 'A' }),
    prospect({ business: 'B', niche: 'gimnasio', city: 'Miami', phone: '(305) 555-0122', web: 'https://b.example.com' }),
    prospect({ business: 'C', niche: 'hotel', city: 'Miami Beach', phone: '(305) 555-0144', web: 'https://c.example.com' }),
  ];
  var existing = [prospect({ business: 'A' })];
  var dnc = prospeccion.createDoNotContactList();
  prospeccion.addDoNotContact(dnc, { business: 'C', phone: '(305) 555-0144', city: 'Miami Beach' }, 'demo');
  var found = prospeccion.discoverCandidates(pool, {}, existing, dnc);
  assert.strictEqual(found.length, 1);
  assert.strictEqual(found[0].business, 'B');
  assert.strictEqual(prospeccion.discoverCandidates(pool, { niche: 'gimnasio' }, [], null).length, 1);
  assert.strictEqual(prospeccion.discoverCandidates(pool, { city: 'Miami Beach' }, [], null).length, 1);
  assert.strictEqual(prospeccion.discoverCandidates(pool, { niche: 'yoga' }, [], null).length, 0);
});
