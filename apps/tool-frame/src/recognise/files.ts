// Declarations of the files the build resolves, for every program that reads this file.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- they declare modules, so there is nothing to import
/// <reference path="./assets.d.ts" />
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm?url';
import arabic from '@tesseract.js-data/ara/4.0.0_best_int/ara.traineddata.gz?url';
import german from '@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz?url';
import english from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import french from '@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz?url';
import italian from '@tesseract.js-data/ita/4.0.0_best_int/ita.traineddata.gz?url';
import portuguese from '@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz?url';
import spanish from '@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz?url';
import { languageForNumbers, tesseractCodes, type RecogniserLanguage } from './languages.ts';
import type { PackedLanguage, ReaderStart } from './messages.ts';
import workerUrl from './worker.ts?worker&url';

/** All from our own origin, with a name that changes with the content. One is loaded when it is needed. */
const addresses: Readonly<Record<RecogniserLanguage, string>> = {
  ar: arabic,
  de: german,
  en: english,
  es: spanish,
  fr: french,
  it: italian,
  pt: portuguese,
};

/** Everything that readers are started with, however many and however often, without a network. */
export interface ReaderFiles {
  readonly script: string;
  readonly start: ReaderStart;
}

/** What was loaded, by its address. One that failed is asked for again. */
const kept = new Map<string, Promise<unknown>>();
function once<Value>(url: string, load: (response: Response) => Promise<Value>): Promise<Value> {
  const known = kept.get(url) as Promise<Value> | undefined;
  if (known !== undefined) return known;
  const loading = fetch(url).then((response) => {
    if (!response.ok) throw new Error('A file did not load');
    return load(response);
  });
  kept.set(url, loading);
  loading.catch(() => kept.delete(url));
  return loading;
}

export async function loadFiles(languages: readonly RecogniserLanguage[]): Promise<ReaderFiles> {
  const [language] = languages;
  if (language === undefined) throw new Error('A language is needed');
  const packed = async (one: RecogniserLanguage): Promise<PackedLanguage> => ({
    code: tesseractCodes[one],
    file: await once(addresses[one], (response) => response.blob()),
  });
  const forNumbers = languageForNumbers(languages);
  const [script, core, numbers, ...own] = await Promise.all([
    // While developing, the worker is many small files that load one another from the server.
    import.meta.env.DEV
      ? workerUrl
      : once(workerUrl, async (response) => URL.createObjectURL(await response.blob())),
    once(coreUrl, (response) => WebAssembly.compileStreaming(response)),
    forNumbers && packed(forNumbers),
    ...languages.map(packed),
  ]);
  return { script, start: { core, languages: own, numbers, language } };
}
