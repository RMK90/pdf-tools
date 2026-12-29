import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { Tesseract, type StartCore } from './tesseract.ts';
import { languageForNumbers, tesseractCodes, type RecogniserLanguage } from './languages.ts';

/** The engine in this process, for scripts and tests: the same files that browsers get. */
export async function nodeTesseract(languages: readonly RecogniserLanguage[]): Promise<Tesseract> {
  const require = createRequire(import.meta.url);
  const start = require('tesseract.js-core/tesseract-core-simd-lstm.js') as StartCore;
  const quiet = () => undefined;
  const core = await start({ print: quiet, printErr: quiet });
  const dataOf = (language: RecogniserLanguage) => {
    const code = tesseractCodes[language];
    const packed = `@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`;
    return { code, data: gunzipSync(readFileSync(require.resolve(packed))) };
  };
  const numbers = languageForNumbers(languages);
  return new Tesseract(core, languages.map(dataOf), numbers && dataOf(numbers));
}
