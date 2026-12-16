import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveUpstreamKey, scrub } from './src/key.js';

const SERVER = 'fw_server_key_0123456789abcdef';
const CLIENT = 'fw_client_key_abcdef0123456789';

test('client bearer wins over the server key', () => {
  const r = resolveUpstreamKey(SERVER, `Bearer ${CLIENT}`);
  assert.equal(r.key, CLIENT);
  assert.equal(r.source, 'client');
});
test('server key used when no client header', () => {
  const r = resolveUpstreamKey(SERVER, '');
  assert.equal(r.key, SERVER);
  assert.equal(r.source, 'server');
});
test('malformed / foreign keys are ignored', () => {
  assert.equal(resolveUpstreamKey(SERVER, 'Bearer sk-ant-not-fireworks').source, 'server');
  assert.equal(resolveUpstreamKey(SERVER, 'Bearer fw_short').source, 'server');
  assert.equal(resolveUpstreamKey('', 'Bearer nope').key, null);
});
test('scrub removes fw_ patterns', () => {
  assert.equal(scrub('key fw_abc123def456 leaked'), 'key fw_[redacted] leaked');
});
