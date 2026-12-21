import { writeFile } from 'node:fs/promises';
import { loadSiteConfig } from '@pdf-tools/config';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { headersFile } from './src/lib/headers.ts';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  // The policy of the pages allows script files only, so none may be written into the page.
  build: { inlineStylesheets: 'never' },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
  integrations: [
    {
      name: 'hosting-headers',
      hooks: {
        'astro:build:done': ({ dir }) =>
          writeFile(new URL('_headers', dir), headersFile(loadSiteConfig(process.env))),
      },
    },
  ],
});
