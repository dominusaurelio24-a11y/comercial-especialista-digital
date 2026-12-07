/**
 * tests/mcp.test.js — MCP server (stdio JSON-RPC) for the Comercial V1
 *
 * Run: node --test tests/mcp.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var mcp = require('../server/mcp-comercial.js');

test('tools/list exposes list_offers, list_followups and list_metrics', function () {
  var res = mcp.handleRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  var names = res.result.tools.map(function (t) { return t.name; });
  assert.deepStrictEqual(names.sort(), ['list_followups', 'list_metrics', 'list_offers']);
});

test('initialize returns the protocol version and server info', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 't', version: '0' } },
  });
  assert.strictEqual(res.result.protocolVersion, '2024-11-05');
  assert.strictEqual(res.result.serverInfo.name, 'comercial-catalogue');
});

test('list_offers returns the 3 demo offers with demo prices', function () {
  var offers = mcp.listOffers();
  assert.strictEqual(offers.length, 3);
  assert.strictEqual(offers[0].id, 'audit');
  assert.strictEqual(offers[0].priceUSD, 0);
});

test('list_followups returns the 2 seeded pending follow-ups', function () {
  var fus = mcp.listFollowups();
  assert.strictEqual(fus.length, 2);
  fus.forEach(function (f) {
    assert.strictEqual(f.status, 'pending');
    assert.strictEqual(f.channel, 'whatsapp-demo');
  });
});

test('list_metrics returns the V1 metrics (6 discovered, 1 sale)', function () {
  var m = mcp.listMetrics();
  assert.strictEqual(m.descubiertos, 6);
  assert.strictEqual(m.ventas, 1);
  assert.strictEqual(m.ingresos, 1490);
});

test('tools/call list_metrics returns structured content', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 5, method: 'tools/call',
    params: { name: 'list_metrics', arguments: {} },
  });
  assert.ok(res.result.content[0].text.indexOf('descubiertos') !== -1);
  assert.strictEqual(res.result.structuredContent.result.descubiertos, 6);
});

test('unknown tool → -32602', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'nope', arguments: {} },
  });
  assert.strictEqual(res.error.code, -32602);
});

test('unknown method → -32601', function () {
  var res = mcp.handleRequest({ jsonrpc: '2.0', id: 3, method: 'resources/list' });
  assert.strictEqual(res.error.code, -32601);
});

test('invalid request (no jsonrpc) → -32600', function () {
  var res = mcp.handleRequest({ id: 4, method: 'tools/list' });
  assert.strictEqual(res.error.code, -32600);
});

test('notifications get no response', function () {
  var res = mcp.handleRequest({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.strictEqual(res, null);
});
