/**
 * tests/i18n.test.js — EN/ES dictionary for the console (DOM-15)
 *
 * Run: node --test tests/i18n.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var i18n = require('../public/js/i18n.js');

test('every key has both EN and ES strings', function () {
  Object.keys(i18n.STRINGS).forEach(function (key) {
    var entry = i18n.STRINGS[key];
    assert.ok(entry.en && entry.en.length > 0, key + ' missing EN');
    assert.ok(entry.es && entry.es.length > 0, key + ' missing ES');
  });
});

test('translate returns the right language', function () {
  assert.strictEqual(i18n.translate('nav.console', 'en'), 'Prospection console');
  assert.strictEqual(i18n.translate('nav.console', 'es'), 'Consola de prospección');
});

test('translate defaults unknown languages to EN', function () {
  assert.strictEqual(i18n.translate('nav.crm', 'fr'), 'CRM');
  assert.strictEqual(i18n.translate('nav.crm', undefined), 'CRM');
});

test('translate returns empty string for an unknown key', function () {
  assert.strictEqual(i18n.translate('no.such.key', 'en'), '');
});

test('toggleLang switches es <-> en', function () {
  assert.strictEqual(i18n.toggleLang('en'), 'es');
  assert.strictEqual(i18n.toggleLang('es'), 'en');
  assert.strictEqual(i18n.toggleLang('fr'), 'es'); // unknown → en → toggles to es
});

test('normalizeLang maps anything non-ES to en', function () {
  assert.strictEqual(i18n.normalizeLang('es'), 'es');
  assert.strictEqual(i18n.normalizeLang('en'), 'en');
  assert.strictEqual(i18n.normalizeLang('pt'), 'en');
  assert.strictEqual(i18n.normalizeLang(null), 'en');
});

test('detectLang detects Spanish browser locales', function () {
  assert.strictEqual(i18n.detectLang('es-ES'), 'es');
  assert.strictEqual(i18n.detectLang('es-MX'), 'es');
  assert.strictEqual(i18n.detectLang('en-US'), 'en');
  assert.strictEqual(i18n.detectLang(''), 'en');
});

test('getSavedLang / saveLang round-trip through injected storage', function () {
  var store = {};
  var storage = {
    getItem: function (k) { return store[k] || null; },
    setItem: function (k, v) { store[k] = v; },
  };
  assert.strictEqual(i18n.getSavedLang(storage), null);
  i18n.saveLang('es', storage);
  assert.strictEqual(i18n.getSavedLang(storage), 'es');
  i18n.saveLang('en', storage);
  assert.strictEqual(i18n.getSavedLang(storage), 'en');
});

test('applyI18n returns 0 without a DOM (Node)', function () {
  assert.strictEqual(i18n.applyI18n(null, 'es'), 0);
  assert.strictEqual(i18n.init(null), 'en');
});

test('console keys exist: steps, CRM, metrics, approval, do-not-contact, learning', function () {
  ['sections.steps', 'sections.crm', 'sections.metrics', 'sections.approval',
   'sections.nocontact', 'sections.learning', 'sections.discover',
   'sections.followups', 'console.approve', 'console.discoverBtn',
   'metrics.discovered', 'metrics.sales', 'metrics.closeRate',
   'metrics.avgCloseDays', 'hero.demoNote'].forEach(function (key) {
    assert.ok(i18n.STRINGS[key], 'missing key ' + key);
  });
});
