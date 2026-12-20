/**
 * The REAL outcome of a compose/rebuild — what `compose_workspace` and every
 * agent-facing build returns to the model (audit P0: "false compose outcome").
 * The tool used to report ok:true even when the build returned null (no
 * dataset, stale run, or a media/document studio pushed through the tabular
 * path). A rejected or impossible compose is now a first-class, labeled result.
 */
export type ComposeOutcome =
  | { ok: true; sessionId: string | null; summary: string }
  | { ok: false; reason: 'no-dataset' | 'stale' | 'reattach' | 'unhandled'; summary: string };
