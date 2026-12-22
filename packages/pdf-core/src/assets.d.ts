// Addresses of files that the build of the tool frame (Vite) resolves.
declare module '*?worker&url' {
  const url: string;
  export default url;
}
declare module 'mupdf/wasm?url' {
  const url: string;
  export default url;
}
declare module '*.ttf?url' {
  const url: string;
  export default url;
}
interface ImportMeta {
  readonly env: { readonly DEV: boolean };
}
