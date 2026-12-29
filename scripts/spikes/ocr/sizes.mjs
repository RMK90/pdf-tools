import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { spike } from './pages.mjs';

/**
 * What a visitor would download for each engine, as files and packed. Our host packs scripts and
 * WebAssembly by itself, language data only if we do. Usage: node scripts/spikes/ocr/sizes.mjs
 */
const modules = path.join(import.meta.dirname, 'node_modules');
const core = `${modules}/tesseract.js-core`;
const files = {
  'tesseract.js, page and worker': [
    `${modules}/tesseract.js/dist/tesseract.esm.min.js`,
    `${modules}/tesseract.js/dist/worker.min.js`,
  ],
  'Tesseract core, WebAssembly in a script': [`${core}/tesseract-core-relaxedsimd-lstm.wasm.js`],
  'Tesseract core, as two files': [
    `${core}/tesseract-core-relaxedsimd-lstm.js`,
    `${core}/tesseract-core-relaxedsimd-lstm.wasm`,
  ],
  'ara, standard': [`${spike}/tessdata/standard/ara.traineddata`],
  'ara, fast': [`${spike}/tessdata/fast/ara.traineddata`],
  'ara, best': [`${spike}/tessdata/best/ara.traineddata`],
  'script/Arabic, fast': [`${spike}/tessdata/fast/Arabic.traineddata`],
  'eng, standard': [`${spike}/tessdata/standard/eng.traineddata`],
  'eng, fast': [`${spike}/tessdata/fast/eng.traineddata`],
  'spa, standard': [`${spike}/tessdata/standard/spa.traineddata`],
  'spa, fast': [`${spike}/tessdata/fast/spa.traineddata`],
  'ONNX Runtime Web, WebAssembly only': [
    `${modules}/onnxruntime-web/dist/ort.wasm.min.mjs`,
    `${modules}/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs`,
    `${modules}/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm`,
  ],
  'OpenCV, which the SDK of PaddleOCR brings': [`${modules}/@techstark/opencv-js/dist/opencv.js`],
  'PP-OCRv5 recogniser, Arabic': [`${spike}/models/arabic_PP-OCRv5_mobile_rec_onnx/inference.onnx`],
  'PP-OCRv5 detector, mobile': [`${spike}/models/PP-OCRv5_mobile_det_onnx/inference.onnx`],
  'PP-OCRv6 detector, small': [`${spike}/models/PP-OCRv6_small_det_onnx/inference.onnx`],
  'PP-OCRv6 detector, tiny': [`${spike}/models/PP-OCRv6_tiny_det_onnx/inference.onnx`],
  'PP-OCRv6 recogniser, small, not Arabic': [
    `${spike}/models/PP-OCRv6_small_rec_onnx/inference.onnx`,
  ],
  'Scribe.js, its scripts': [`${modules}/scribe.js-ocr/js`, `${modules}/scribe.js-ocr/scribe.js`],
  'Scribe.js, its Tesseract': [
    `${modules}/scribe.js-ocr/tess/core/tesseract-core-relaxedsimd.js`,
    `${modules}/scribe.js-ocr/tess/core/tesseract-core-relaxedsimd.wasm`,
  ],
  'Scribe.js, Latin fonts': [`${modules}/scribe.js-ocr/fonts/latin`],
};
const all = (file) =>
  statSync(file).isDirectory()
    ? readdirSync(file).flatMap((name) => all(path.join(file, name)))
    : [file];
const mb = (bytes) => (bytes / 1e6).toFixed(1);
console.log('| Part | MB | gzip | brotli |\n| --- | --- | --- | --- |');
for (const [name, list] of Object.entries(files)) {
  const parts = list.flatMap(all).map((file) => readFileSync(file));
  const sum = (pack) => mb(parts.reduce((total, part) => total + pack(part).length, 0));
  // 9 of 11: about what a host does at most, and minutes faster.
  const brotli = (part) =>
    brotliCompressSync(part, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } });
  console.log(`| ${name} | ${sum((part) => part)} | ${sum(gzipSync)} | ${sum(brotli)} |`);
}
