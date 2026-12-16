/**
 * EagleForge MCP server (stdio, minimal JSON-RPC 2.0 — MCP 2024-11-05).
 * Lets any coding agent inspect the catalog, validate compositions, check
 * SQL against the workspace policy, and read the docs — the same contracts
 * the browser runtime uses.
 */
import readline from 'node:readline';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Node 24 type-strips these TS workspace packages (erasable syntax only).
const { CapabilityRegistry } = await import('@eagle/capability-registry');

const here = dirname(fileURLToPath(import.meta.url));
const docsDir = join(here, '..', '..', '..', 'docs');

const registry = new CapabilityRegistry();
registry.registerBuiltins();

function readDoc(topic) {
  const map = {
    architecture: 'ARCHITECTURE.md', kernel: 'DAG-EXECUTION.md', security: 'SECURITY.md',
    capabilities: 'CAPABILITY-REGISTRY.md', roadmap: 'ROADMAP.md', integrations: 'INTEGRATIONS.md',
  };
  const f = map[topic] ?? `${topic}.md`;
  try { return readFileSync(join(docsDir, f), 'utf-8'); } catch { return `no doc for '${topic}' — try: ${Object.keys(map).join(', ')}`; }
}

const TOOLS = [
  {
    name: 'eagleforge_catalog',
    description: 'List every EagleForge capability (id, description, input fields) and workspace component type — read this before composing plans.',
    inputSchema: { type: 'object', required: [], properties: {} },
    run: () => ({
      capabilities: registry.all().map((c) => ({ id: c.id, description: c.description, inputs: Object.keys(c.inputSchema.properties ?? {}), produces: c.produces })),
      components: ['metric', 'slider', 'select', 'table', 'barchart', 'line', 'pie', 'rulecheck', 'badge', 'text', 'dagview', 'export', 'card', 'list', 'searchinput', 'evidence', 'waveform', 'audio', 'videoinspector'],
      note: 'Compose {plan, workspace} envelopes; validate refs against these ids only.',
    }),
  },
{
    name: 'eagleforge_docs',
    description: 'Read EagleForge documentation: architecture | kernel | security | capabilities | roadmap | integrations.',
    inputSchema: { type: 'object', required: ['topic'], properties: { topic: { type: 'string' } } },
    run: ({ topic }) => ({ topic, content: readDoc(String(topic)) }),
  },
  {
    name: 'eagleforge_sql_policy',
    description: 'Check a SQL statement against the workspace policy (read-only SELECT/WITH; controlled CREATE TABLE … AS SELECT; DROP only for workspace tables).',
    inputSchema: { type: 'object', required: ['sql'], properties: { sql: { type: 'string' }, createdTables: { type: 'array', items: { type: 'string' } } } },
    run: async ({ sql, createdTables }) => {
      const { assertSafeSqlPolicy } = await import('../../web/src/lib/sqlPolicy.ts');
      try {
        assertSafeSqlPolicy(String(sql), new Set((createdTables ?? []).map(String)));
        return { allowed: true };
      } catch (e) {
        return { allowed: false, code: e.code ?? 'E_SQL', message: e.message };
      }
    },
  },
];

const rl = readline.createInterface({ input: process.stdin, terminal: false });
const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');

rl.on('line', async (line) => {
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  const { id, method, params } = msg;
  if (method === 'initialize') {
    send({ jsonrpc: '2.0', id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'eagleforge', version: '0.1.0' } } });
    return;
  }
  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS.map(({ run, ...t }) => t) } });
    return;
  }
  if (method === 'tools/call') {
    const tool = TOOLS.find((t) => t.name === params?.name);
    if (!tool) { send({ jsonrpc: '2.0', id, error: { code: -32601, message: `unknown tool ${params?.name}` } }); return; }
    try {
      const result = await tool.run(params?.arguments ?? {});
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] } });
    } catch (e) {
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }], isError: true } });
    }
    return;
  }
  // notifications (initialized, etc.) — no response
});
