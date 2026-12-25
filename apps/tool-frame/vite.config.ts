import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isHiddenFromSearch, loadSiteConfig, robotsTxt } from '@pdf-tools/config';
import { isLocale, toolContent } from '@pdf-tools/i18n';
import { buildPages, frameTools, publishedTools, tools as allTools } from '@pdf-tools/tools';
import { defineConfig, type Plugin } from 'vite';
import { documentHeaders, headersFile } from './src/headers.ts';

const config = loadSiteConfig(process.env);
const tools = publishedTools(allTools, config.siteEnv);
const mupdfWasm = new URL('mupdf-wasm.wasm', import.meta.resolve('mupdf')).pathname.replace(
  /^\/(?=[A-Za-z]:)/,
  '',
);
const { origins, limits } = config;
const shownTools = frameTools(tools, toolContent, config.locales.filter(isLocale));
/**
 * The frame of each tool page lives at the same path as the page. Opened on its own, it sends
 * people to that page, so the path is all it needs (the tool and language arrive from the shell).
 */
const framePaths = buildPages(tools, config.locales.filter(isLocale))
  .filter(({ tool }) => tool?.tier === 1)
  .map(({ path }) => path);

const fromEngine = (file: string) =>
  createRequire(import.meta.resolve('@pdf-tools/pdf-core')).resolve(file);

/** Texts that must be published with the software. "pnpm notices:build" writes the first one. */
const legalTexts = {
  'THIRD_PARTY_NOTICES.txt': new URL('../../THIRD_PARTY_NOTICES', import.meta.url),
  // The fonts for text that is written into documents. They are dependencies of the engine package.
  'licences/vazirmatn.txt': fromEngine('@expo-google-fonts/vazirmatn/LICENSE_FONT'),
  'licences/noto-sans.txt': fromEngine('@expo-google-fonts/noto-sans/LICENSE_FONT'),
  'licences/noto-sans-arabic.txt': createRequire(import.meta.url).resolve(
    '@fontsource-variable/noto-sans-arabic/LICENSE',
  ),
};

/** While developing, Vite writes styles into the page, which the policy refuses. Builds do not. */
function devHeaders(): Record<string, string> {
  const headers = { ...documentHeaders(origins) };
  const policy = headers['Content-Security-Policy'] ?? '';
  headers['Content-Security-Policy'] = policy.replace(
    "style-src 'self'",
    "style-src 'self' 'unsafe-inline'",
  );
  return headers;
}

/** Adds the legal texts, the headers for static hosting and a list of every file it may request. */
function hostingFiles(): Plugin {
  return {
    name: 'hosting-files',
    enforce: 'post',
    configureServer(server) {
      for (const [name, file] of Object.entries(legalTexts)) {
        server.middlewares.use(`/${name}`, (_request, response) => {
          response.setHeader('content-type', 'text/plain; charset=utf-8');
          response.end(readFileSync(file));
        });
      }
      server.middlewares.use((request, response, next) => {
        const url = decodeURI(request.url ?? '');
        if (!framePaths.includes(url)) {
          next();
          return;
        }
        const template = readFileSync(new URL('index.html', import.meta.url), 'utf8');
        server.transformIndexHtml(url, template).then((html) => {
          response.setHeader('content-type', 'text/html; charset=utf-8');
          response.end(html);
        }, next);
      });
    },
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      const frame = index?.type === 'asset' ? index.source : '';
      // Staging keeps crawlers out. Elsewhere the pages of this origin say "noindex" themselves.
      const robots = isHiddenFromSearch(config) ? { 'robots.txt': robotsTxt(config) } : {};
      const files = [
        '/',
        ...[...Object.keys(bundle), ...Object.keys(legalTexts), ...Object.keys(robots)].map(
          (file) => `/${file}`,
        ),
        ...framePaths.map((path) => encodeURI(path)),
      ].sort();

      const emit = (fileName: string, source: string | Uint8Array) =>
        this.emitFile({ type: 'asset', fileName, source });
      for (const [name, file] of Object.entries(legalTexts)) emit(name, readFileSync(file));
      for (const [name, text] of Object.entries(robots)) emit(name, text);
      for (const path of framePaths) emit(`${path.slice(1)}index.html`, frame);
      emit('_headers', headersFile(config));
      emit('asset-manifest.json', `${JSON.stringify(files, null, 2)}\n`);
    },
  };
}

export default defineConfig(({ mode }) => {
  // Pages for measuring and testing the engine. They are built apart and never deployed.
  const labPage = ['bench', 'golden'].find((name) => name === mode);
  return {
    plugins: [hostingFiles()],
    define: {
      __SHELL_ORIGIN__: JSON.stringify(origins.shell),
      __TOOLS__: JSON.stringify(shownTools),
      __DIAGNOSTICS__: JSON.stringify(config.siteEnv !== 'production'),
      __LIMITS__: JSON.stringify(limits),
    },
    server: {
      port: Number(new URL(origins.tool).port) || 4322,
      strictPort: true,
      headers: devHeaders(),
    },
    // Pre-bundling would separate the engine's script from its WebAssembly file.
    optimizeDeps: { exclude: ['mupdf'] },
    oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
    resolve: {
      // The engine's WebAssembly file, which its package does not export.
      alias: [{ find: /^mupdf\/wasm(?=\?|$)/, replacement: mupdfWasm }],
    },
    worker: {
      format: 'es',
      // One file, so that the page can keep it in memory and start new workers from it offline.
      rolldownOptions: { output: { codeSplitting: false } },
    },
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
