import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidZaiKey, zaiBaseFor, zaiKnownModels, scrub } from './src/key.js';

test('z.ai keys are id.secret pairs', () => {
  assert.equal(isValidZaiKey('abcd1234efgh5678.secret.part-09'), true);
  assert.equal(isValidZaiKey('fw_server_key_0123456789abcdef'), false);
  assert.equal(isValidZaiKey('no-dot-here'), false);
});
test('plan → base mapping', () => {
  assert.equal(zaiBaseFor('coding'), 'https://api.z.ai/api/coding/paas/v4');
  assert.equal(zaiBaseFor('api'), 'https://api.z.ai/api/paas/v4');
  assert.equal(zaiBaseFor('nonsense'), null);
});
test('scrub leaves z.ai keys alone but redacts fw_', () => {
  assert.equal(scrub('id.secret pair stays'), 'id.secret pair stays');
  assert.equal(scrub('fw_abcdef123456 gone'), 'fw_[redacted] gone');
});

test('known model sets per plan (catalog fallback)', () => {
  assert.deepEqual(zaiKnownModels('coding'), ['glm-5.4', 'glm-5.3', 'glm-5.3-flash', 'glm-4.6']);
  assert.ok(zaiKnownModels('api').includes('glm-5.3'));
  assert.deepEqual(zaiKnownModels('nonsense'), []);
});
