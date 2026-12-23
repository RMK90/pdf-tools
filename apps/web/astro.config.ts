import { rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { isHiddenFromSearch, loadSiteConfig } from '@pdf-tools/config';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { headersFile, redirectsFile } from './src/lib/headers.ts';

const config = loadSiteConfig(process.env);

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  // The policy of the pages allows script files only, so none may be written into the page.
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [tailwindcss()],
    build: { assetsInlineLimit: 0 },
    define: { __DIAGNOSTICS__: JSON.stringify(config.siteEnv !== 'production') },
  },
  integrations: [
    {
      name: 'hosting-files',
      hooks: {
        // While developing, the root redirects as the static host does it with "_redirects".
        'astro:server:setup': ({ server }) => {
          server.middlewares.use((request, response, next) => {
            if (request.url !== '/') {
              next();
              return;
            }
            response.writeHead(302, { location: `/${config.defaultLocale}/` });
            response.end();
          });
        },
        'astro:build:done': async ({ dir }) => {
          await writeFile(new URL('_headers', dir), headersFile(config));
          await writeFile(new URL('_redirects', dir), redirectsFile(config));
          // Hosts look for a file with this name next to the pages, not for a folder.
          for (const locale of config.locales) {
            await rename(
              new URL(`${locale}/404/index.html`, dir),
              new URL(`${locale}/404.html`, dir),
            );
            await rmdir(new URL(`${locale}/404/`, dir));
          }
          // Nothing points search engines at a site they must stay away from.
          if (isHiddenFromSearch(config)) await rm(new URL('sitemap.xml', dir));
        },
      },
    },
  ],
});
