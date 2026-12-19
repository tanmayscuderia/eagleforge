/** Copies self-hosted engine assets into dist/vendor (runs after vite build):
 *  OCR (tesseract) + DuckDB-WASM — the analytics engine must not call the
 *  CDN at runtime (local-first + no flaky third-party availability). */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, '..');
const require = createRequire(import.meta.url);
const dist = join(webRoot, 'dist', 'vendor', 'tesseract');

const copies = [
  ['tesseract.js', 'dist/worker.min.js', 'worker.min.js'],
  ['tesseract.js-core', 'tesseract-core-lstm.wasm.js', 'core/tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core', 'tesseract-core-simd-lstm.wasm.js', 'core/tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core', 'tesseract-core-relaxedsimd-lstm.wasm.js', 'core/tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/eng', '4.0.0_best_int/eng.traineddata.gz', 'lang/eng.traineddata.gz'],
];

// the package's exports map hides package.json — resolve the entry and walk up to dist/
const duckdbDist = join(dirname(dirname(require.resolve('@duckdb/duckdb-wasm', { paths: [webRoot] }))), 'dist');
const duckdbOut = join(webRoot, 'dist', 'vendor', 'duckdb');
const duckdbCopies = [
  'duckdb-browser-mvp.worker.js',
  'duckdb-browser-eh.worker.js',
  'duckdb-browser-coi.pthread.worker.js',
  'duckdb-mvp.wasm',
  'duckdb-eh.wasm',
];

for (const [pkg, from, to] of copies) {
  const pkgDir = dirname(require.resolve(join(pkg, 'package.json'), { paths: [webRoot] }));
  const src = join(pkgDir, from);
  const dst = join(dist, to);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
}

mkdirSync(duckdbOut, { recursive: true });
for (const file of duckdbCopies) copyFileSync(join(duckdbDist, file), join(duckdbOut, file));

console.log('vendor: OCR engine assets copied to dist/vendor/tesseract');
console.log('vendor: DuckDB-WASM engine assets copied to dist/vendor/duckdb');
