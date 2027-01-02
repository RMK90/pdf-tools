import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isHiddenFromSearch, loadSiteConfig, robotsTxt } from '@pdf-tools/config';
import {
  catalogues,
  homeWords,
  idPhotoWords,
  isLocale,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import {
  buildPages,
  findsScannedTables,
  frameTexts,
  frameTools,
  hasNewHome,
  openTexts,
  optionNames,
  photoChoices,
  publishedTools,
  tools as allTools,
  type ToolRunner,
} from '@pdf-tools/tools';
import { defineConfig, type Plugin } from 'vite';
import { documentHeaders, headersFile } from './src/headers.ts';
import { needsStages } from './src/needs-stages.ts';

const config = loadSiteConfig(process.env);
const tools = publishedTools(allTools, config.siteEnv);
const mupdfWasm = new URL('mupdf-wasm.wasm', import.meta.resolve('mupdf')).pathname.replace(
  /^\/(?=[A-Za-z]:)/,
  '',
);
const { origins, limits } = config;
const siteLocales = config.locales.filter(isLocale);
/**
 * The frame of each tool page lives at the same path as the page. Opened on its own, it sends
 * people to that page, so the path is all it needs (the tool and language arrive from the shell).
 */
const isNewHome = hasNewHome(config.siteEnv);
const framePages = buildPages(tools, siteLocales).filter(
  // The card "Open a file" is a frame of the home page.
  ({ id, tool }) => tool?.tier === 1 || (isNewHome && id === 'home'),
);
const framePaths = framePages.map(({ path }) => path);

const WORDS = 'virtual:words';
/** Of the module with the words of one language. The zero byte tells other plugins to leave it. */
const wordsId = (locale: Locale) => `\0${WORDS}/${locale}`;

/** Something in each language, in a script of its own, so that a visitor loads one language. */
function byLanguage(
  module: string,
  loader: string,
  exportsOf: (locale: Locale) => Readonly<Record<string, unknown>>,
): Plugin {
  return {
    name: `${module.replace('virtual:', '')}-by-language`,
    resolveId: (id) => (id === module || id.startsWith(`${module}/`) ? `\0${id}` : undefined),
    load(id) {
      if (id === `\0${module}`) {
        const loaders = siteLocales.map(
          (locale) => `${JSON.stringify(locale)}: () => import('${module}/${locale}')`,
        );
        return `export const ${loader} = { ${loaders.join(', ')} };`;
      }
      const locale = siteLocales.find((one) => `\0${module}/${one}` === id);
      if (locale === undefined) return undefined;
      return Object.entries(exportsOf(locale))
        .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
        .join('\n');
    },
  };
}
const hasIdPhotos = tools.some(({ variants = [] }) => variants.some(({ idPhoto }) => idPhoto));

const fromEngine = (file: string) =>
  createRequire(import.meta.resolve('@pdf-tools/pdf-core')).resolve(file);

/** Texts that must be published with the software. "pnpm notices:build" writes the first one. */
const legalTexts = {
  'THIRD_PARTY_NOTICES.txt': new URL('../../THIRD_PARTY_NOTICES', import.meta.url),
  // The fonts for text that is written into documents. They are dependencies of the engine package.
  'licences/vazirmatn.txt': fromEngine('@expo-google-fonts/vazirmatn/LICENSE_FONT'),
  'licences/noto-sans.txt': fromEngine('@expo-google-fonts/noto-sans/LICENSE_FONT'),
  // Those that changed lines are set in, cut down and with another name (docs/THIRD_PARTY.md).
  'licences/carlito.txt': fromEngine('@expo-google-fonts/carlito/LICENSE_FONT'),
  'licences/gelasio.txt': fromEngine('@expo-google-fonts/gelasio/LICENSE_FONT'),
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
      const frame = index?.type === 'asset' ? String(index.source) : '';
      const scripts = Object.values(bundle).filter((file) => file.type === 'chunk');
      const begun = scripts.find(({ isEntry }) => isEntry)?.fileName;
      /** A script and all that it imports, but for what the page starts with. */
      const withImports = (name: string, found = new Set<string>()): ReadonlySet<string> => {
        if (name === begun || found.has(name)) return found;
        found.add(name);
        for (const { fileName, imports } of scripts)
          if (fileName === name) for (const one of imports) withImports(one, found);
        return found;
      };
      const scriptOf = (isIt: (module: string) => boolean, what: string) => {
        const script = scripts.find(({ facadeModuleId }) => isIt(facadeModuleId ?? ''));
        if (script === undefined) throw new Error(`The build has no ${what}`);
        return script.fileName;
      };
      const endsIn = (file: string) => (module: string) =>
        module.replaceAll('\\', '/').endsWith(file);
      /** Asks at once for the words of its language and the code of its tool, and not one after another. */
      const frameIn = (locale: Locale, run: ToolRunner | undefined) => {
        const words = scriptOf((module) => module === wordsId(locale), `words for "${locale}"`);
        const needed = [
          words,
          ...(run?.stage === 'editor' ? [scriptOf(endsIn('/src/editor/index.ts'), 'editor')] : []),
          ...(run !== undefined && needsStages(run)
            ? [scriptOf(endsIn('/ui/src/stages.tsx'), 'stages')]
            : []),
        ];
        const all = new Set(needed.flatMap((name) => [...withImports(name)]));
        const links = [...all].map(
          (name) => `  <link rel="modulepreload" crossorigin href="/${name}" />\n`,
        );
        return frame.replace('</head>', `${links.join('  ')}  </head>`);
      };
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
      // The pages for measuring the engine are built without the frame.
      if (index !== undefined) {
        for (const { path, locale, tool } of framePages) {
          emit(`${path.slice(1)}index.html`, frameIn(locale, tool?.run));
        }
      }
      emit('_headers', headersFile(config));
      emit('asset-manifest.json', `${JSON.stringify(files, null, 2)}\n`);
    },
  };
}

/** What is built beside the site, by mode. A page tries text recognition by itself, without its tool. */
const labPages = { bench: ['bench.html'], golden: ['golden.html', 'recognise.html'] };

export default defineConfig(({ mode }) => {
  // Pages for measuring and testing the engine. They are built apart and never deployed.
  const labPage = (['bench', 'golden'] as const).find((name) => name === mode);
  return {
    plugins: [
      byLanguage(WORDS, 'loadWords', (locale) => ({
        catalogue: catalogues[locale],
        texts: frameTexts(tools, toolContent, locale),
      })),
      byLanguage('virtual:id-photo', 'loadPhotoWords', (locale) => ({
        choices: photoChoices(locale),
        words: idPhotoWords[locale].tool,
      })),
      byLanguage('virtual:home', 'loadHomeWords', (locale) => {
        const { card, open, idPhoto } = homeWords[locale];
        const { title, text } = card;
        return {
          card: { title, text },
          open,
          tools: openTexts(tools, toolContent, locale, { 'id-photo': idPhoto }),
        };
      }),
      hostingFiles(),
    ],
    define: {
      __SHELL_ORIGIN__: JSON.stringify(origins.shell),
      __TOOLS__: JSON.stringify(frameTools(tools, siteLocales)),
      __ID_PHOTO__: JSON.stringify(hasIdPhotos),
      __SCANS__: JSON.stringify(tools.some(({ run }) => run.recognises === true)),
      __SCAN_TABLES__: JSON.stringify(findsScannedTables(tools)),
      __LAYOUT__: JSON.stringify(
        tools.some((tool) => tool.id === 'pdf-to-word' && optionNames(tool).includes('result')),
      ),
      __EXCEL__: JSON.stringify(tools.some(({ run }) => run.operation === 'pdf-to-excel')),
      __EDITOR__: JSON.stringify(tools.some(({ run }) => run.stage === 'editor')),
      __OPEN_FILE__: JSON.stringify(isNewHome),
      __ARCHIVES__: JSON.stringify(tools.some(({ run }) => run.archives === true)),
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
      ...(labPage === undefined ? {} : { rolldownOptions: { input: labPages[labPage] } }),
    },
  };
});
