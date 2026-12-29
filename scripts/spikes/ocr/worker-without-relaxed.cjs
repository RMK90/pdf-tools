// The build of tesseract.js 7 for "relaxed SIMD" cannot run the exact models ("best"): a function is
// missing. This worker says that the computer has only plain SIMD, and gets the build before it.
const detect = require('wasm-feature-detect');
detect.relaxedSimd = () => Promise.resolve(false);
require('tesseract.js/src/worker-script/node/index.js');
