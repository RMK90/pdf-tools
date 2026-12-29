/** The package has no types of its own. See "tesseract.ts" for the part that is used. */
declare module 'tesseract.js-core/tesseract-core-simd-lstm.js' {
  const start: import('./tesseract.ts').StartCore;
  export default start;
}
// Addresses of files that the build of the tool frame (Vite) resolves.
declare module 'tesseract.js-core/*.wasm?url' {
  const url: string;
  export default url;
}
declare module '*.traineddata.gz?url' {
  const url: string;
  export default url;
}
