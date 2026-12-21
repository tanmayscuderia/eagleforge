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
const DEV = { allowServerKey: true }; // SERVER_KEY_FALLBACK=1 — local dev / private deployments only
test('PUBLIC DEFAULT: the env key is never handed to a request without a bearer (BYOK-only)', () => {
  const r = resolveUpstreamKey(SERVER, '');
  assert.equal(r.key, null);
  assert.equal(r.source, 'none');
  assert.equal(resolveUpstreamKey(SERVER, undefined).key, null);
});
test('SERVER_KEY_FALLBACK opt-in (dev / private only): the env key serves when no bearer arrives — and a client bearer still wins', () => {
  const r = resolveUpstreamKey(SERVER, '', DEV);
  assert.equal(r.key, SERVER);
  assert.equal(r.source, 'server');
  assert.equal(resolveUpstreamKey(SERVER, `Bearer ${CLIENT}`, DEV).key, CLIENT);
});
test('malformed / foreign bearers never become keys — and never unlock the env key on a public deploy', () => {
  assert.equal(resolveUpstreamKey(SERVER, 'Bearer sk-ant-not-fireworks').source, 'none');
  assert.equal(resolveUpstreamKey(SERVER, 'Bearer fw_short').source, 'none');
  assert.equal(resolveUpstreamKey('', 'Bearer nope').key, null);
  assert.equal(resolveUpstreamKey(SERVER, 'Bearer sk-ant-not-fireworks', DEV).source, 'server'); // the dev fallback still applies to a garbage bearer
});
test('an invalid env key is never used, even with the fallback enabled', () => {
  assert.equal(resolveUpstreamKey('fw_short', '', DEV).key, null);
  assert.equal(resolveUpstreamKey('', '', DEV).key, null);
});
test('scrub removes fw_ patterns', () => {
  assert.equal(scrub('key fw_abc123def456 leaked'), 'key fw_[redacted] leaked');
});
