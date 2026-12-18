/**
 * MCP server smoke — spawns the bundled dist/server.mjs over stdio and drives
 * the real JSON-RPC surface: initialize → tools/list → tools/call. Fails if
 * any step errors or the tool count regresses. Run via `pnpm --filter @eagle/mcp test`.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const serverPath = join(here, '..', 'dist', 'server.mjs');

/** One stdio round-trip: send requests, collect responses until `want` replies arrive. */
function rpc(requests, want, timeoutMs = 15_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    const replies = [];
    let buf = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error(`smoke timeout — got ${replies.length}/${want} replies`)); }, timeoutMs);
    child.stdout.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line) continue;
        try { replies.push(JSON.parse(line)); } catch { /* ignore partial */ }
        if (replies.length >= want) {
          clearTimeout(timer);
          child.kill();
          resolve(replies);
        }
      }
    });
    child.stderr.on('data', () => { /* startup noise */ });
    child.on('exit', (code) => { clearTimeout(timer); if (replies.length < want) reject(new Error(`server exited ${code} after ${replies.length} replies`)); });
    for (const r of requests) child.stdin.write(JSON.stringify(r) + '\n');
    child.stdin.end();
  });
}

test('MCP: initialize answers with the eagleforge serverInfo', async () => {
  const [init] = await rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
  ], 1);
  assert.equal(init.result.serverInfo.name, 'eagleforge');
  assert.equal(init.result.protocolVersion, '2024-11-05');
});

test('MCP: tools/list exposes the core tool surface', async () => {
  const [, tools] = await rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
  ], 2);
  const names = tools.result.tools.map((t) => t.name);
  for (const expected of ['eagleforge_catalog', 'eagleforge_design_actions', 'eagleforge_agent_memory', 'eagleforge_events', 'eagleforge_docs', 'eagleforge_sql_policy']) {
    assert.ok(names.includes(expected), `missing tool ${expected}`);
  }
});

test('MCP: tools/call runs the bundled contracts + sql policy', async () => {
  const [, , doc, sql] = await rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'eagleforge_docs', arguments: { topic: 'kernel' } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'eagleforge_sql_policy', arguments: { sql: 'DROP TABLE users' } } },
  ], 4);
  const docPayload = JSON.parse(doc.result.content[0].text);
  assert.ok(docPayload.content.includes('DAG'), 'docs read should return the kernel doc');
  const sqlPayload = JSON.parse(sql.result.content[0].text);
  assert.equal(sqlPayload.allowed, false, 'DROP must be rejected by the policy');
});

