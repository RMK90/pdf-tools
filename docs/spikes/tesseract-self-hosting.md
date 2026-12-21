# Spike: self-hosting Tesseract.js

Research only, nothing installed. Versions: `tesseract.js` 7.0.0, `tesseract.js-core` 7.0.0.

By default everything below except the main script comes from cdn.jsdelivr.net, which hard rule 9
forbids. Every address can be overridden.

## What loads at run time

| Asset | Default source | Size | gzip | Option |
| --- | --- | --- | --- | --- |
| Main script `tesseract.esm.min.js` | Our bundle | 63 KB | 11 KB | none |
| Worker `worker.min.js` | CDN | 111 KB | 34 KB | `workerPath` |
| Engine, one of three LSTM builds | CDN | 3.90 MB | 1.45 MB (1.12 MB Brotli) | `corePath` |
| Language data, one file per language | CDN | see below | | `langPath` |

The engine file is chosen in the browser: `tesseract-core-relaxedsimd-lstm.wasm.js`,
`tesseract-core-simd-lstm.wasm.js` or `tesseract-core-lstm.wasm.js`. Each contains its WebAssembly as
text. All three must be hosted; a visitor loads one. The builds without `-lstm` are only for the old
recognition engine and are not needed.

Language data, gzipped as downloaded, from `@tesseract.js-data/<lang>` (MIT package):

| Language | `4.0.0_best_int` (default with LSTM) | `4.0.0` |
| --- | --- | --- |
| English | 2.95 MB | 10.92 MB |
| French | 0.71 MB | 6.28 MB |
| German | 1.33 MB | 7.10 MB |
| Spanish | 2.10 MB | 8.36 MB |
| Arabic | 1.66 MB | 1.67 MB |

First use for one English page: about 4.5 MB.

## How each will be served

| Asset | Plan |
| --- | --- |
| All files | Copied from the pinned npm packages at build time into `/assets/ocr/<version>/` on the tool origin, and so listed in `asset-manifest.json` |
| Worker | `workerPath` set, `workerBlobURL: false`, so that it loads as a normal file of our origin |
| Engine | `corePath` set to the folder, so that the browser still picks its build |
| Language data | `langPath` set to our folder. Loaded only for the language the user picks |
| Headers | The same as other tool files. A long cache time, since the version is in the path |

## To check when it is built

- The worker contains one `new Function`. The policy of the tool origin blocks that. It may be an unused fallback; run it under the policy first.
- The worker is a classic script and loads the engine with `importScripts`. The policy allows that for our own origin.
- Language data is stored in IndexedDB by default (`cacheMethod`). It holds no user data, but the privacy page should mention it, or set `cacheMethod: 'none'` and rely on the HTTP cache.
- `expectNoNetwork` in `e2e/no-network.ts` fails if any default address is missed.
- The language data comes from the Tesseract project under Apache-2.0. Confirm for each file that is shipped, and record the libraries inside the engine, as was done for MuPDF.
