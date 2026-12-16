/** Copies self-hosted OCR engine assets into dist/vendor (runs after vite build). */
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

for (const [pkg, from, to] of copies) {
  const pkgDir = dirname(require.resolve(join(pkg, 'package.json'), { paths: [webRoot] }));
  const src = join(pkgDir, from);
  const dst = join(dist, to);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
}
console.log('vendor: OCR engine assets copied to dist/vendor/tesseract');
