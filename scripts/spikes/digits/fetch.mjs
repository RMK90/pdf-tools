import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { kept } from './pages.mjs';

/**
 * Fetches the data and models of the study, each into a folder of its own that Git ignores, and says how
 * large each is as loaded and packed. Nothing but the address is sent. Usage: node scripts/spikes/digits/fetch.mjs
 */
const tessdata = (kind, commit, file) =>
  `https://raw.githubusercontent.com/tesseract-ocr/tessdata_${kind}/${commit}/${file}`;
const fast = '87416418657359cb625c412a48b6e1d6d41c29bd';
const best = 'e12c65a915945e4c28e237a9b52bc4a8f39a0cec';
const paddle = 'https://huggingface.co/PaddlePaddle/arabic_PP-OCRv5_mobile_rec_onnx/resolve/main';
const wanted = {
  'script-fast': [tessdata('fast', fast, 'script/Arabic.traineddata')],
  'script-best': [tessdata('best', best, 'script/Arabic.traineddata')],
  'ara-best': [tessdata('best', best, 'ara.traineddata')],
  'fas-fast': [tessdata('fast', fast, 'fas.traineddata')],
  paddle: [`${paddle}/inference.onnx`, `${paddle}/inference.yml`],
};
for (const [folder, addresses] of Object.entries(wanted))
  for (const address of addresses) {
    const file = path.join(kept('models', folder), path.basename(address));
    if (!existsSync(file)) {
      const response = await fetch(address, { headers: { 'user-agent': 'fetch' } });
      if (!response.ok) throw new Error(`${address}: ${response.status}`);
      writeFileSync(file, await response.bytes());
    }
    const bytes = readFileSync(file);
    const mb = (count) => `${(count / 1e6).toFixed(2)} MB`;
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    console.log(address, mb(bytes.length), 'packed', mb(gzipSync(bytes).length), hash);
  }
