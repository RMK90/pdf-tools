import { loadSiteConfig } from '@pdf-tools/config';
import { defineConfig, type Plugin } from 'vite';
import { documentHeaders, headersFile } from './src/headers.ts';

const { origins } = loadSiteConfig(process.env);

/** Adds the headers for static hosting and a list of every file the frame may request. */
function hostingFiles(): Plugin {
  return {
    name: 'hosting-files',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = ['/', ...Object.keys(bundle).map((file) => `/${file}`)].sort();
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
  const isBench = mode === 'bench';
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
      outDir: isBench ? 'dist-bench' : 'dist',
      // The policy allows files of our own origin only, so nothing is turned into a data: URL.
      assetsInlineLimit: 0,
      modulePreload: false,
      ...(isBench ? { rolldownOptions: { input: 'bench.html' } } : {}),
    },
  };
});
