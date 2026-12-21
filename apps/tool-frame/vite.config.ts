import { readFileSync } from 'node:fs';
import { loadSiteConfig } from '@pdf-tools/config';
import { defineConfig, type Plugin } from 'vite';
import { documentHeaders, headersFile } from './src/headers.ts';

const { origins } = loadSiteConfig(process.env);

const NOTICES = 'THIRD_PARTY_NOTICES.txt';
/** Written by "pnpm notices:build", which "pnpm build" and "pnpm dev" run first. */
const readNotices = () => readFileSync(new URL('../../THIRD_PARTY_NOTICES', import.meta.url));

/** Adds the notices, the headers for static hosting and a list of every file the frame may request. */
function hostingFiles(): Plugin {
  return {
    name: 'hosting-files',
    enforce: 'post',
    configureServer(server) {
      server.middlewares.use(`/${NOTICES}`, (_request, response) => {
        response.setHeader('content-type', 'text/plain; charset=utf-8');
        response.end(readNotices());
      });
    },
    generateBundle(_options, bundle) {
      const files = ['/', ...[...Object.keys(bundle), NOTICES].map((file) => `/${file}`)].sort();
      this.emitFile({ type: 'asset', fileName: NOTICES, source: readNotices() });
      this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile(origins) });
      this.emitFile({
        type: 'asset',
        fileName: 'asset-manifest.json',
        source: `${JSON.stringify(files, null, 2)}\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Pages for measuring and testing the engine. They are built apart and never deployed.
  const labPage = ['bench', 'golden'].find((name) => name === mode);
  return {
    plugins: [hostingFiles()],
    define: { __SHELL_ORIGIN__: JSON.stringify(origins.shell) },
    server: {
      port: Number(new URL(origins.tool).port) || 4322,
      strictPort: true,
      headers: documentHeaders(origins),
    },
    // Pre-bundling would separate the engine's script from its WebAssembly file.
    optimizeDeps: { exclude: ['mupdf'] },
    worker: { format: 'es' },
    build: {
      target: 'esnext',
      outDir: labPage === undefined ? 'dist' : `dist-${labPage}`,
      // The policy allows files of our own origin only, so nothing is turned into a data: URL.
      assetsInlineLimit: 0,
      modulePreload: false,
      ...(labPage === undefined ? {} : { rolldownOptions: { input: `${labPage}.html` } }),
    },
  };
});
