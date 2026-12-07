/**
 * tests/catalogos.test.js — Catalogue as pure data: business 1 (dental)
 * and business 2 (cleaning) share the same shape; the engine works
 * with either, changing only the data file.
 *
 * Run: node --test tests/catalogos.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var catalog = require('../public/js/catalog.js');
var catalogLimpieza = require('../public/js/catalog-limpieza.js');
var prospeccion = require('../public/js/prospeccion.js');

function checkCatalogShape(cat, name) {
  assert.ok(cat.BUSINESS.name, name + ': BUSINESS.name missing');
  assert.ok(cat.BUSINESS.address, name + ': BUSINESS.address missing');
  assert.ok(cat.BUSINESS.phone, name + ': BUSINESS.phone missing');
  assert.ok(cat.HOURS.label.en && cat.HOURS.label.es, name + ': HOURS labels missing');
  assert.ok(Array.isArray(cat.SERVICES) && cat.SERVICES.length >= 3, name + ': needs >= 3 services');
  cat.SERVICES.forEach(function (s) {
    assert.ok(s.id, name + ': service without id');
    assert.ok(s.name.en && s.name.es, name + ': service ' + s.id + ' missing EN/ES name');
    assert.strictEqual(typeof s.priceUSD, 'number', name + ': service ' + s.id + ' price must be a number');
  });
  assert.ok(Array.isArray(cat.OFFERS) && cat.OFFERS.length >= 1, name + ': needs offers');
  assert.ok(cat.getOffer('audit'), name + ': free audit offer missing');
  assert.strictEqual(cat.getOffer('audit').priceUSD, 0, name + ': audit must be free');
  assert.ok(cat.DEMO && typeof cat.DEMO.conversionValueUSD === 'number', name + ': DEMO value missing');
}

test('business 1 (dental clinic) has the catalogue shape', function () {
  checkCatalogShape(catalog, 'dental');
  assert.strictEqual(catalog.BUSINESS.type, 'dental_clinic');
  assert.strictEqual(catalog.BUSINESS.name, 'Clínica Dental Sonrisa Miami');
});

test('business 2 (cleaning company) has the same catalogue shape', function () {
  checkCatalogShape(catalogLimpieza, 'limpieza');
  assert.strictEqual(catalogLimpieza.BUSINESS.type, 'cleaning_company');
  assert.strictEqual(catalogLimpieza.BUSINESS.name, 'Limpieza Total Miami');
});

test('the two businesses are different', function () {
  assert.notStrictEqual(catalog.BUSINESS.name, catalogLimpieza.BUSINESS.name);
  assert.notStrictEqual(catalog.BUSINESS.phone, catalogLimpieza.BUSINESS.phone);
  assert.notStrictEqual(catalog.DEMO.conversionValueUSD, catalogLimpieza.DEMO.conversionValueUSD);
});

test('both catalogues expose the service ids the offer map points to', function () {
  ['plan-corporativo', 'jornada-revision'].forEach(function (id) {
    assert.ok(catalog.getService(id), 'dental missing service ' + id);
    assert.ok(catalogLimpieza.getService(id), 'limpieza missing service ' + id);
  });
});

test('getService returns null for an unknown id; listServices returns a copy', function () {
  assert.strictEqual(catalog.getService('nope'), null);
  var list = catalog.listServices();
  list.pop();
  assert.strictEqual(catalog.listServices().length, 3);
});

test('the engine selects an offer with EITHER catalogue (data-only swap)', function () {
  [catalog, catalogLimpieza].forEach(function (cat) {
    var res = prospeccion.createProspect({
      business: 'X', city: 'Miami', country: 'Estados Unidos', niche: 'hotel', source: 'directorio',
    });
    var p = res.prospect;
    prospeccion.diagnoseProspect(p, [
      { problem: 'Sin cobertura', evidence: 'Web sin beneficios', severity: 5, type: 'sin_cobertura' },
    ]);
    var sel = prospeccion.selectOffer(p, cat);
    assert.strictEqual(sel.ok, true);
    assert.strictEqual(sel.offer.serviceId, 'plan-corporativo');
    assert.strictEqual(sel.offer.priceUSD, cat.getService('plan-corporativo').priceUSD);
  });
});

test('micro-result uses each catalogue own demo conversion value', function () {
  var mk = function () {
    var res = prospeccion.createProspect({
      business: 'X', city: 'Miami', country: 'Estados Unidos', niche: 'hotel', source: 'directorio',
    });
    return res.prospect;
  };
  var d = prospeccion.buildMicroResult(mk(), catalog, { monthlySearches: 100, noAnswerRate: 0.5 });
  assert.strictEqual(d.monthlyLossUSD, 50 * 120);
  var l = prospeccion.buildMicroResult(mk(), catalogLimpieza, { monthlySearches: 100, noAnswerRate: 0.5 });
  assert.strictEqual(l.monthlyLossUSD, 50 * 180);
});

test('no catalogue contains the unapproved round-2 proposal prices', function () {
  var dump = JSON.stringify(catalog) + JSON.stringify(catalogLimpieza);
  assert.ok(dump.indexOf('1990') === -1, 'US$1,990 must not appear');
  assert.ok(dump.indexOf('397') === -1, 'US$397 must not appear');
});

test('all demo prices are labelled demo in their descriptions/notes', function () {
  catalog.listServices().forEach(function (s) {
    assert.ok(s.description.en.indexOf('demo price') !== -1, s.id + ' EN description must say demo price');
    assert.ok(s.description.es.indexOf('precio de demo') !== -1, s.id + ' ES description must say precio de demo');
  });
});
