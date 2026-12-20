/**
 * Stable non-crypto fingerprints for DISPLAY and provenance — dataset
 * fingerprints on memory facts, the code preview on an approval button, the
 * DuckDB table name of a dataset. Never a security primitive: the one-shot
 * code permit keeps its SHA-256 payload hash inside lib/codeCapability.
 */

/** FNV-1a, 32-bit, seeded — hex. */
export function fnv1a32(text: string, seed = 0x811c9dc5): string {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** 16-hex fingerprint — two FNV-1a passes with different seeds. */
export function textHash(text: string): string {
  return fnv1a32(text) + fnv1a32(text, 0x9e3779b9);
}
