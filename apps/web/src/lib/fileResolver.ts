/**
 * File resolution for capabilities — the bridge between the AGENT surface
 * (where the model can only reference a file by ref, never construct a
 * File object) and the DIRECT surface (the DAG executor and studio code,
 * which pass real File literals). Every file-consuming capability accepts
 * BOTH: `file` (raw literal, wins) or `fileRef` (resolved through the
 * app's ingested-media registry). Without this, agent-issued
 * run_capability calls on media caps crash with
 * "a.arrayBuffer is not a function" — a JSON object is not a File.
 */
export type FileResolver = (ref?: string) => File | null;

export function resolveMediaFile(input: { file?: unknown; fileRef?: unknown }, resolve: FileResolver): File {
  const f = input.file;
  if (f instanceof File) return f;
  const r = resolve(typeof input.fileRef === 'string' ? input.fileRef : undefined);
  if (!r) {
    throw Object.assign(
      new Error('no media file is loaded — ingest one first, or pass fileRef from get_workspace_state (E_NO_FILE)'),
      { code: 'E_NO_FILE', recoverable: false },
    );
  }
  return r;
}

/** Input schema shared by every file-consuming capability — honest about both surfaces. */
export const fileOrRefSchema = (): Record<string, unknown> => ({
  type: 'object',
  properties: {
    file: { type: 'object', description: 'raw File literal (DAG/studio path)' },
    fileRef: { type: 'string', description: 'file reference from get_workspace_state (agent path); defaults to the active media' },
  },
});
