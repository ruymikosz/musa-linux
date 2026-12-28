'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { isMuseUrl, windowOpenDecision, permissionAllowed } =
  require('../src/url-policy');

test('reconhece o Muse oficial', () => {
  assert.strictEqual(isMuseUrl('https://muse.ai/'), true);
  assert.strictEqual(isMuseUrl('https://www.muse.ai/chat'), true);
  assert.strictEqual(isMuseUrl('http://muse.ai/'), false);
  assert.strictEqual(isMuseUrl('https://muse.ai.evil.example/'), false);
  assert.strictEqual(isMuseUrl('não é url'), false);
});

test('janela nova: Muse dentro, resto fora, esquema estranho negado', () => {
  assert.strictEqual(windowOpenDecision('https://muse.ai/x'), 'internal');
  assert.strictEqual(windowOpenDecision('https://example.com/'), 'external');
  assert.strictEqual(windowOpenDecision('mailto:a@b.example'), 'external');
  assert.strictEqual(windowOpenDecision('file:///etc/passwd'), 'deny');
  assert.strictEqual(windowOpenDecision('javascript:alert(1)'), 'deny');
});

test('permissões só para a origem oficial', () => {
  assert.strictEqual(permissionAllowed('media', 'https://muse.ai/'), true);
  assert.strictEqual(permissionAllowed('media', 'https://example.com/'), false);
  assert.strictEqual(permissionAllowed('geolocation', 'https://muse.ai/'), false);
});
