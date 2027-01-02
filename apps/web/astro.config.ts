import { glob, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isAdTest, isHiddenFromSearch, loadSiteConfig } from '@pdf-tools/config';
import tailwindcss from '@tailwindcss/vite';
import { isLocale } from '@pdf-tools/i18n';
import { hasNewHome } from '@pdf-tools/tools';
import { defineConfig } from 'astro/config';
import { FAILURE_STYLES, failureStyles, failureWords } from './src/lib/failure-words.ts';
import { withEarlyScripts } from './src/lib/early-scripts.ts';
import { headersFile, redirectsFile } from './src/lib/headers.ts';
import { withStarter } from './src/lib/starter.ts';

const config = loadSiteConfig(process.env);
/** Only one of them is in the build, so that the public site holds neither the code nor the styles of the other. */
const home = hasNewHome(config.siteEnv) ? 'home/NewHome.astro' : 'PublicHome.astro';
const wordsOfFailure = failureWords(config.locales.filter(isLocale));

/** Names every file that the scripts of a page need in the page itself. */
async function nameScripts(dir: URL): Promise<void> {
  const cwd = fileURLToPath(dir);
  const scripts = new Map<string, string>();
  for await (const name of glob('_astro/*.js', { cwd }))
    scripts.set(
      name.slice('_astro/'.length),
      await readFile(new URL(name.replaceAll('\\', '/'), dir), 'utf8'),
    );
  const codeOf = (name: string): string => {
    const code = scripts.get(name);
    if (code === undefined)
      throw new Error(`A script imports "${name}", which is not in the build`);
    return code;
  };
  for await (const name of glob('**/*.html', { cwd })) {
    const file = new URL(encodeURI(name.replaceAll('\\', '/')), dir);
    const html = await readFile(file, 'utf8');
    const named = withEarlyScripts(html, codeOf);
    if (named !== html) await writeFile(file, named);
  }
}

/** Starts the scripts of every page in the way that the policy with ads trusts. */
async function startScripts(dir: URL): Promise<string[]> {
  const hashes = new Set<string>();
  const cwd = fileURLToPath(dir);
  for await (const name of glob('**/*.html', { cwd })) {
    const file = new URL(encodeURI(name.replaceAll('\\', '/')), dir);
    const { html, hash } = withStarter(await readFile(file, 'utf8'));
    await writeFile(file, html);
    hashes.add(hash);
  }
  return [...hashes].sort();
}

async function removeAdScript(dir: URL): Promise<void> {
  const found: string[] = [];
  for await (const name of glob('_astro/Ads.astro_*.js', { cwd: fileURLToPath(dir) })) {
    found.push(name);
  }
  if (found.length !== 1) throw new Error('The script for ads was not found');
  for (const name of found) await rm(new URL(name.replaceAll('\\', '/'), dir));
}

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  // The policy of the pages allows script files only, so none may be written into the page.
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: 'failure-words',
        resolveId: (id) => (id === FAILURE_STYLES ? id : undefined),
        load: (id) => (id === FAILURE_STYLES ? failureStyles(wordsOfFailure) : undefined),
      },
    ],
    resolve: {
      alias: {
        'virtual:home': fileURLToPath(new URL(`./src/components/${home}`, import.meta.url)),
      },
    },
    build: { assetsInlineLimit: 0 },
    define: {
      __FAILURE_WORDS__: JSON.stringify(wordsOfFailure),
      __DIAGNOSTICS__: JSON.stringify(config.siteEnv !== 'production'),
      __ADS__: JSON.stringify({
        publisher: config.ads.provider.publisher,
        isTest: isAdTest(config),
      }),
    },
  },
  integrations: [
    {
      name: 'staging-pages',
      hooks: {
        // Added here and not left empty there: Astro builds the script of every page that it knows.
        'astro:config:setup': ({ injectRoute }) => {
          if (config.siteEnv !== 'production')
            injectRoute({ pattern: '/en/parts', entrypoint: './src/staging/parts.astro' });
        },
      },
    },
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
          await nameScripts(dir);
          const hashes = config.flags.ads ? await startScripts(dir) : [];
          // Astro builds the script of every component, whether a page has it or not.
          if (!config.flags.ads) await removeAdScript(dir);
          await writeFile(new URL('_headers', dir), headersFile(config, hashes));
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
