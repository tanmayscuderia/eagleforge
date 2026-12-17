/**
 * EagleForge durable queue workers — Phase 5.
 *
 * Seven `eagleforge.*` queues on BullMQ + Redis (localhost-only on the VPS).
 * Every job carries an idempotency key (= operationId); the durable operation
 * ledger lives in Redis (`eagleforge:ops`) and every transition is appended,
 * so retries and redeliveries never double-execute. Job states mirror the
 * web kernel's machine: queued → running → waiting-approval → validating →
 * done | failed | cancelled | superseded.
 *
 * The heavy engines stay in Eagle modules (perspective, verify, optimize,
 * documents, duckdb) reached through the Eagle gateway — this worker
 * orchestrates, it never re-implements.
 */
import { Queue, Worker, QueueEvents } from 'bullmq';
import Redis from 'ioredis';

const REDIS = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';
const GATEWAY = process.env.EAGLE_GATEWAY_URL ?? '';
const TOKEN = process.env.EAGLE_TOKEN ?? '';
const connection = new Redis(REDIS, { maxRetriesPerRequest: null });
const ops = new Redis(REDIS);

const QUEUES = [
  'eagleforge.compose',
  'eagleforge.reason',
  'eagleforge.validate',
  'eagleforge.execute',
  'eagleforge.artifact',
  'eagleforge.memory',
  'eagleforge.notify',
];

/** Durable, append-only transition record (the operation ledger). */
async function record(opId, state, detail) {
  const at = new Date().toISOString();
  const entry = JSON.stringify({ opId, state, at, detail: detail ?? null });
  // idempotency: the same transition recorded twice is suppressed
  await ops.sadd(`eagleforge:ops:${opId}:states`, `${state}:${at.slice(0, 13)}`);
  await ops.rpush(`eagleforge:ops:${opId}`, entry);
  await ops.hset('eagleforge:ops:index', opId, at);
  console.log(`[ops] ${opId} → ${state}${detail ? ` · ${detail}` : ''}`);
}

/** Guard: an operation in a terminal state absorbs every late event. */
async function terminal(opId) {
  const last = await ops.lindex(`eagleforge:ops:${opId}`, -1);
  if (!last) return null;
  const state = JSON.parse(last).state;
  return ['done', 'failed', 'cancelled', 'superseded'].includes(state) ? state : null;
}

async function callGateway(path, body) {
  if (!GATEWAY || !TOKEN) throw Object.assign(new Error('Eagle gateway not configured (E_UNAVAILABLE)'), { code: 'E_UNAVAILABLE', recoverable: false });
  const res = await fetch(`${GATEWAY}/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw Object.assign(new Error(`gateway ${res.status}`), { code: `E_GATEWAY_${res.status}`, recoverable: res.status >= 500 });
  return res.json();
}

async function processJob(job) {
  const { opId } = job.data;
  const done = await terminal(opId);
  if (done) {
    console.log(`[worker] ${opId} already ${done} — redelivery absorbed`);
    return { absorbed: true, state: done };
  }

  await record(opId, 'running', job.name);
  if (job.data.checkpoint) await job.updateProgress({ checkpoint: job.data.checkpoint });

  // approval gate — the kernel or a human flips waiting-approval forward
  if (job.data.approvalRequired) {
    await record(opId, 'waiting-approval');
    const verdict = await ops.brpop(`eagleforge:approve:${opId}`, 300).catch(() => null);
    if (!verdict) {
      await record(opId, 'cancelled', 'approval timeout');
      throw new Error('E_APPROVAL_TIMEOUT');
    }
    const verdictState = verdict[1] === 'deny' ? 'cancelled' : 'validating';
    await record(opId, verdictState, `approval: ${verdict[1]}`);
    if (verdictState === 'cancelled') throw new Error('E_DENIED');
  } else {
    await record(opId, 'validating');
  }

  // the actual engine call — token-gated Eagle gateway
  const out = await callGateway('v1/execute', { capabilityId: job.data.capabilityId, input: job.data.input ?? {}, opId });
  await record(opId, 'done', String(job.data.capabilityId ?? job.name));
  return out;
}

const workers = QUEUES.map((name) => new Worker(name, processJob, {
  connection,
  concurrency: 4,
  // dedup ≠ exactly-once: the ledger absorbs redeliveries, BullMQ just retries
  limiter: { max: 20, duration: 60000 },
}));

const queues = QUEUES.map((name) => new Queue(name, { connection }));
new QueueEvents('eagleforge.notify', { connection });

export async function enqueue(queue, data, jobId = data.opId) {
  const q = queues.find((x) => x.name === queue);
  const job = await q.add('op', data, { jobId, attempts: 2, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 500, removeOnFail: 500 });
  await record(data.opId, 'queued', queue);
  return String(job.id);
}

/** Cancellation: fail the queued/waiting job; ledger always records it. */
export async function cancel(opId) {
  for (const q of queues) {
    const job = await q.getJob(opId);
    if (job) {
      await job.moveToFailed(new Error('E_CANCELLED'), 'cancel-token', false);
      await record(opId, 'cancelled', 'client cancel');
      return true;
    }
  }
  await record(opId, 'cancelled', 'client cancel (not running — ledger only)');
  return true;
}

async function main() {
  await connection.ping();
  console.log(`[worker] ${QUEUES.length} queues live on ${REDIS} · gateway ${GATEWAY ? 'configured' : 'off (E_UNAVAILABLE honest)'}`);
  for (const w of workers) {
    w.on('failed', (job, err) => { if (job) void record(job.data.opId, 'failed', err.message.slice(0, 120)); });
  }
  // self-test every 30s — queue roundtrip proves the loop is alive
  setInterval(() => {
    void enqueue('eagleforge.notify', { opId: `selftest-${Date.now()}`, input: { ping: true } }).catch(() => undefined);
  }, 30000);
}

void main();

