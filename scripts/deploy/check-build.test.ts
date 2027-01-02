import { loadSiteConfig, type SiteConfig } from '@pdf-tools/config';
import { exampleProduction } from '@pdf-tools/config/example';
import { catalogues, guideContent, homeWords, toolContent } from '@pdf-tools/i18n';
import { pageIcons, toolIcons, tools, type VariantDefinition } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { checkBuild, type BuiltFiles } from './check-build.ts';

const config = loadSiteConfig({
  SITE_ENV: 'staging',
  SHELL_ORIGIN: 'https://shell.example',
  TOOL_ORIGIN: 'https://tool.example',
});

/** As the page carries them, for a site like today's. */
const facts = `<article data-privacy-facts="${JSON.stringify({
  tiers: [1],
  thirdParties: [],
  analytics: false,
  ads: false,
  hosting: 'Cloudflare',
}).replaceAll('"', '&#34;')}">`;
const pages = [
  ['en/index.html', '<a href="https://tool.example/en/merge-pdf/">'],
  ['en/privacy/index.html', facts],
  ['ar/سياسة-الخصوصية/index.html', facts],
  ['404.html', ''],
  ['favicon.svg', ''],
  ['en/404.html', ''],
  ['ar/404.html', ''],
  // Without a privacy page of its own.
  ['es/404.html', ''],
  ['es/manifest.webmanifest', ''],
  ['de/404.html', ''],
  ['de/manifest.webmanifest', ''],
  ['it/404.html', ''],
  ['it/manifest.webmanifest', ''],
  ['fr/404.html', ''],
  ['fr/manifest.webmanifest', ''],
  ['pt/404.html', ''],
  ['pt/manifest.webmanifest', ''],
  ['en/manifest.webmanifest', ''],
  ['ar/manifest.webmanifest', ''],
] as const;

const shell = (): Map<string, string> =>
  new Map([
    [
      '_headers',
      '/*\n  Content-Security-Policy: frame-src https://tool.example blob:\n  X-Robots-Tag: noindex, nofollow\n',
    ],
    ['_redirects', '/ /en/ 302\n'],
    ['robots.txt', 'User-agent: *\nDisallow: /\n'],
    ['THIRD_PARTY_NOTICES.txt', 'Notices'],
    ...pages,
  ]);
const tool = (): Map<string, string> =>
  new Map([
    [
      '_headers',
      '/*\n  Content-Security-Policy: frame-ancestors https://shell.example\n  X-Robots-Tag: noindex, nofollow\n',
    ],
    ['robots.txt', 'User-agent: *\nDisallow: /\n'],
    ['THIRD_PARTY_NOTICES.txt', 'Notices'],
    ['assets/index.js', 'postMessage(n,`https://shell.example`)'],
  ]);

const check = (site: 'shell' | 'tool', files: BuiltFiles) => checkBuild(site, files, config);

test('refuses a tool on the public site that only staging may have', () => {
  const production = loadSiteConfig(exampleProduction);
  const name = 'en/redact-pdf/index.html';
  const expected = `${name} belongs to a tool that is not published yet`;
  const held = tools.map((one) =>
    one.id === 'redact' ? { ...one, stagingOnly: true as const } : one,
  );
  for (const site of ['shell', 'tool'] as const) {
    const files = new Map([[name, '']]);
    expect(checkBuild(site, files, production, held)).toContain(expected);
    expect(checkBuild(site, files, config, held)).not.toContain(expected);
    // Published since D-123.
    expect(checkBuild(site, files, production)).not.toContain(expected);
  }
});

test('refuses the icon of a page of a tool while the public site keeps its home page', () => {
  const files = new Map([
    ['en/index.html', `<path d="${pageIcons['id-photo']?.path ?? '-'}"></path>`],
  ]);
  const found = (one: SiteConfig) =>
    checkBuild('shell', files, one).filter((problem) => / icon\b/.test(problem));
  expect(found(loadSiteConfig(exampleProduction))).toEqual([
    'en/index.html has the icon of "id-photo", which is not published yet',
  ]);
  expect(found(config)).toEqual([]);
});

test('refuses the icon of a tool that is not published yet, and the page of all icons', () => {
  const production = loadSiteConfig(exampleProduction);
  const held = tools.map((one) =>
    one.id === 'redact' ? { ...one, stagingOnly: true as const } : one,
  );
  const files = new Map([
    ['en/index.html', `<path d="${toolIcons.redact.path}"></path>`],
    ['assets/index.js', `[{path:\`${toolIcons.redact.path}\`}]`],
    ['en/merge-pdf/index.html', `<path d="${toolIcons.merge.path}"></path>`],
    ['en/tool-icons/index.html', ''],
  ]);
  const found = (config: SiteConfig) =>
    checkBuild('shell', files, config, held).filter((one) => / icons?\b/.test(one));
  expect(found(production)).toEqual([
    'en/index.html has the icon of "redact", which is not published yet',
    'assets/index.js has the icon of "redact", which is not published yet',
    'en/tool-icons/index.html shows all icons, for staging alone',
  ]);
  expect(found(config)).toEqual([]);
});

test('refuses the page of the parts on the public site, its script and its looks', () => {
  const production = loadSiteConfig(exampleProduction);
  const files = new Map([
    ['en/parts/index.html', ''],
    ['_astro/parts.js', 'e(`div`,{class:`shop-ground`})'],
    ['_astro/parts.css', '.shop-ground{display:grid}'],
    // What the parts themselves are called is no sign.
    ['_astro/editor.css', '.part-button{display:flex}'],
  ]);
  const found = (config: SiteConfig) =>
    checkBuild('shell', files, config).filter((one) => one.includes('the parts'));
  expect(found(production)).toEqual([
    'en/parts/index.html shows the parts, for staging alone',
    '_astro/parts.js shows the parts, for staging alone',
    '_astro/parts.css shows the parts, for staging alone',
  ]);
  expect(found(config)).toEqual([]);
});

test('refuses the sentences of a tool that is not published yet, on its page and in the tool', () => {
  const production = loadSiteConfig(exampleProduction);
  const content = toolContent['edit-pdf'];
  const problem = (name: string) =>
    `${name} has the texts of "edit-pdf", which is not published yet`;
  const files = new Map([
    ['assets/words.js', JSON.stringify(content?.labels.en.says)],
    ['assets/words-ar.js', JSON.stringify(content?.labels.ar.says)],
    ['ar/index.html', `<p>${content?.summary.ar ?? '-'}</p>`],
    // The words that other tools say too are no sign of it.
    ['assets/other.js', JSON.stringify(toolContent['add-text']?.labels.en)],
  ]);
  const found = (config: SiteConfig, all = tools) =>
    checkBuild('tool', files, config, all).filter((one) => one.includes('the texts of'));
  expect(found(production)).toEqual(
    ['assets/words.js', 'assets/words-ar.js', 'ar/index.html'].map(problem),
  );
  expect(found(config)).toEqual([]);
  const opened = tools.map(({ stagingOnly, ...one }) =>
    one.id === 'edit-pdf' || stagingOnly === undefined ? one : { ...one, stagingOnly },
  );
  expect(found(production, opened)).toEqual([]);
});

test('a sentence of a public tool may hold the words of one that waits, which alone are refused', () => {
  const production = loadSiteConfig(exampleProduction);
  const own = toolContent['edit-pdf']?.labels.it.says?.['permanent'];
  const files = new Map([
    // In Italian its label begins like one of the public "fill-form".
    ['assets/it.js', JSON.stringify(toolContent['fill-form']?.labels.it)],
    ['assets/both.js', JSON.stringify([toolContent['fill-form']?.labels.it, own])],
  ]);
  expect(files.get('assets/it.js')).toContain(own);
  const found = checkBuild('tool', files, production).filter((one) => one.includes('the texts of'));
  expect(found).toEqual(['assets/both.js has the texts of "edit-pdf", which is not published yet']);
});

test('refuses a page of a tool on the public site that only staging may have', () => {
  const production = loadSiteConfig(exampleProduction);
  const held = tools.map(({ variants, ...tool }) => ({
    ...tool,
    ...(variants && {
      variants: variants.map((one) =>
        one.id === 'id-photo' ? { ...one, stagingOnly: true as const } : one,
      ),
    }),
  }));
  // Its page of tables waits with it.
  for (const slug of ['crop-photo-to-passport-size', 'passport-photo-sizes-by-country']) {
    const name = `en/crop-image/${slug}/index.html`;
    const expected = `${name} belongs to a tool that is not published yet`;
    for (const site of ['shell', 'tool'] as const) {
      const files = new Map([[name, '']]);
      expect(checkBuild(site, files, production, held)).toContain(expected);
      expect(checkBuild(site, files, config, held)).not.toContain(expected);
      expect(checkBuild(site, files, production)).not.toContain(expected);
    }
  }
});

test('refuses the reader of scans on the public site, and every sentence about it', () => {
  const production = loadSiteConfig(exampleProduction);
  const problem = (name: string) => `${name} reads scans, which is not published yet`;
  const { choice, tickFirst } = toolContent['pdf-to-word']?.labels.fr.scans ?? {};
  const files = new Map([
    ['assets/words.js', JSON.stringify({ choice })],
    ['assets/excel.js', JSON.stringify(toolContent['pdf-to-excel']?.labels.fr.scans)],
    ['fr/pdf-en-word/index.html', JSON.stringify({ tickFirst })],
    ['assets/reader.js', 'fetch(`/assets/fra.traineddata-1.gz`)'],
    ['assets/other.js', 'fetch(`/assets/worker.js`)'],
    // Names what the source holds, published or not.
    ['THIRD_PARTY_NOTICES.txt', 'fra.traineddata'],
  ]);
  /** The registry with some tools, or pages of tools, that wait on staging. */
  const waiting = (...ids: string[]) =>
    tools.map(({ variants, ...one }) => ({
      ...one,
      ...(ids.includes(one.id) && { stagingOnly: true as const }),
      ...(variants && {
        variants: variants.map((page) =>
          ids.includes(page.id) ? { ...page, stagingOnly: true as const } : page,
        ),
      }),
    }));
  const found = (config: SiteConfig, all = waiting('ocr', 'scan')) =>
    checkBuild('tool', files, config, all).filter((one) => one.endsWith(problem('')));
  expect(found(production)).toEqual(
    ['assets/words.js', 'assets/excel.js', 'fr/pdf-en-word/index.html', 'assets/reader.js'].map(
      problem,
    ),
  );
  expect(found(config)).toEqual([]);
  // The reader alone may come first.
  expect(found(production, waiting('scan'))).toEqual(
    ['assets/words.js', 'fr/pdf-en-word/index.html'].map(problem),
  );
  // All of it is public since S43.
  expect(found(production, waiting())).toEqual([]);
});

const open = ({ stagingOnly, ...page }: VariantDefinition): VariantDefinition =>
  stagingOnly === undefined ? page : { ...page };

test('refuses the finder of tables in scans on the public site, and every sentence of its page', () => {
  const production = loadSiteConfig(exampleProduction);
  const problem = (name: string) => `${name} finds tables in scans, which is not published yet`;
  const page = toolContent['pdf-to-excel']?.variants['scan']?.ar;
  const files = new Map([
    ['assets/worker.js', 'new RegExp("^[|¦!]+$")'],
    ['assets/worker-2.js', 'new RegExp("^[|\\xA6!]+$")'],
    ['assets/tool.js', '{de:`gegen unter zwischen wenn nur noch mehr so um`}'],
    ['assets/words.js', JSON.stringify({ read: page?.scans?.['read'] })],
    ['ar/index.html', `<p>${page?.intro ?? ''}</p>`],
    ['assets/other.js', 'fetch(`/assets/worker.js`)'],
  ]);
  const found = (config: SiteConfig, all = tools) =>
    checkBuild('tool', files, config, all).filter((one) => one.endsWith(problem('')));
  const refused = ['worker.js', 'worker-2.js', 'tool.js', 'words.js'].map((one) => `assets/${one}`);
  expect(found(production)).toEqual([...refused, 'ar/index.html'].map(problem));
  expect(found(config)).toEqual([]);
  const opened = tools.map((tool) =>
    tool.id === 'pdf-to-excel' ? { ...tool, variants: (tool.variants ?? []).map(open) } : tool,
  );
  expect(found(production, opened)).toEqual([]);
});

test('refuses the code of the layout on a public site whose tool does not offer it', () => {
  const production = loadSiteConfig(exampleProduction);
  const problem = (name: string) => `${name} has an option that is not published yet`;
  const files = new Map([
    ['assets/worker.js', '`<w:trHeight w:val="${height}"/>`'],
    ['assets/other.js', '`<w:tr>`'],
  ]);
  const found = (config: SiteConfig, all = tools) =>
    checkBuild('tool', files, config, all).filter((one) => one.endsWith(problem('')));
  const waiting = tools.map((tool) =>
    tool.id === 'pdf-to-word' ? { ...tool, waitingOptions: ['result'] } : tool,
  );
  expect(found(production, waiting)).toEqual(['assets/worker.js'].map(problem));
  expect(found(config, waiting)).toEqual([]);
  expect(found(production)).toEqual([]);
});

test('accepts complete builds', () => {
  expect(check('shell', shell())).toEqual([]);
  expect(check('tool', tool())).toEqual([]);
});

test.each([
  'http://localhost:4321',
  'https://localhost',
  '//127.0.0.1:8080',
  'http://[::1]:4322',
  'http://0.0.0.0',
])('refuses a file that still points to this computer: %s', (origin) => {
  const files = tool();
  files.set('assets/index.js', `fetch("${origin}/x")`);
  expect(check('tool', files)).toEqual([`assets/index.js names ${origin}`]);
});

test.each([
  ['_headers', 'shell', 'is missing'],
  ['_redirects', 'shell', 'is missing'],
  ['THIRD_PARTY_NOTICES.txt', 'tool', 'is missing'],
  ['robots.txt', 'tool', 'is missing'],
] as const)('refuses a build without %s', (name, site, problem) => {
  const files = site === 'shell' ? shell() : tool();
  files.delete(name);
  expect(check(site, files)).toContain(`${name} ${problem}`);
});

test('refuses headers that name other origins than the ones of the build', () => {
  const files = tool();
  files.set(
    '_headers',
    '/*\n  Content-Security-Policy: frame-ancestors https://other.example\n  X-Robots-Tag: noindex, nofollow\n',
  );
  expect(check('tool', files)).toEqual([
    '_headers does not let https://shell.example embed the tool',
  ]);
});

test('refuses staging builds that invite search engines', () => {
  const files = shell();
  files.set('robots.txt', 'User-agent: *\nAllow: /\n');
  files.set('sitemap.xml', '<urlset/>');
  files.set('_headers', '/*\n  Content-Security-Policy: frame-src https://tool.example blob:\n');
  expect(check('shell', files)).toEqual([
    '_headers does not keep search engines away',
    'robots.txt does not keep search engines away',
    'sitemap.xml must not exist in staging',
  ]);
});

test('refuses a shell without a page for unknown addresses in each language', () => {
  const files = shell();
  files.delete('ar/404.html');
  expect(check('shell', files)).toEqual(['ar/404.html is missing']);
});

test('refuses a privacy page that says something else than the config', () => {
  const files = shell();
  files.set('en/privacy/index.html', facts.replace('&#34;ads&#34;:false', '&#34;ads&#34;:true'));
  expect(check('shell', files)).toEqual([
    'en/privacy/index.html states other facts than the config',
  ]);
  files.delete('en/privacy/index.html');
  expect(check('shell', files)).toEqual(['1 privacy pages, expected one for each of 2 languages']);
});

const production = loadSiteConfig(exampleProduction);
const https = 'Strict-Transport-Security: max-age=31536000';
const live = (): Map<string, string> =>
  new Map([
    [
      '_headers',
      `/*\n  Content-Security-Policy: frame-src ${production.origins.tool} blob:\n  ${https}\n`,
    ],
    ['_redirects', '/ /en/ 302\n'],
    ['robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${production.origins.shell}/sitemap.xml\n`],
    ['sitemap.xml', '<urlset/>'],
    ['THIRD_PARTY_NOTICES.txt', 'Notices'],
    ...pages,
  ]);

test('accepts a complete production build', () => {
  expect(checkBuild('shell', live(), production)).toEqual([]);
});

test('refuses a production build that hides from search engines or allows plain http', () => {
  const files = live();
  files.set(
    '_headers',
    `/*\n  Content-Security-Policy: frame-src ${production.origins.tool} blob:\n  X-Robots-Tag: noindex, nofollow\n`,
  );
  files.set('robots.txt', 'User-agent: *\nDisallow: /\n');
  files.delete('sitemap.xml');
  expect(checkBuild('shell', files, production)).toEqual([
    `_headers does not send ${https}`,
    '_headers hides the site from search engines',
    'robots.txt hides the site from search engines',
    'sitemap.xml is missing',
  ]);
});

test('lets a production build keep the notices alone out of search', () => {
  const files = live();
  const headers = files.get('_headers') ?? '';
  files.set('_headers', `${headers}\n/THIRD_PARTY_NOTICES.txt\n  X-Robots-Tag: noindex\n`);
  expect(checkBuild('shell', files, production)).toEqual([]);
  files.set('_headers', `${headers}\n/en/*\n  X-Robots-Tag: noindex\n`);
  expect(checkBuild('shell', files, production)).toEqual([
    '_headers hides the site from search engines',
  ]);
});

test('refuses a production build that still shows a placeholder', () => {
  const files = live();
  files.set('en/terms/index.html', 'By [OPERATOR NAME], contact@placeholder.invalid');
  expect(checkBuild('shell', files, production)).toEqual([
    'en/terms/index.html shows the placeholder [OPERATOR NAME]',
    'en/terms/index.html shows the placeholder contact@placeholder.invalid',
  ]);
});

test('lets a public page say what the editor or the new home page will say too', () => {
  const production = loadSiteConfig(exampleProduction);
  const noneFound = Object.values(catalogues.en).find(
    (message) => typeof message === 'string' && message.includes(homeWords.en.search.noneText),
  );
  if (typeof noneFound !== 'string') throw new Error('The public search says something else');
  const unchanged = catalogues.en['will.pdf'];
  expect(toolContent['edit-pdf']?.labels.en.says?.['saveOriginal']).toBe(unchanged);
  const files = new Map([
    ['en/index.html', noneFound],
    ['assets/en.js', `a:"${unchanged}",b:"${noneFound}"`],
    ['assets/both.js', `${noneFound} ${homeWords.en.card.text}`],
  ]);
  const found = checkBuild('tool', files, production).join('\n');
  expect(found).not.toMatch(/(en\/index\.html|assets\/en\.js) has the texts/);
  expect(found).toContain('assets/both.js has the texts of the new home page');
});

test('refuses a sentence of the new home page on the public site', () => {
  const production = loadSiteConfig(exampleProduction);
  const problem = (name: string) =>
    `${name} has the texts of the new home page, which is not published yet`;
  const files = new Map([
    ['en/index.html', homeWords.en.intro],
    ['assets/fr.js', homeWords.fr.card.text],
    ['assets/de.js', 'Hier wird zusammengefügt'],
    ['en/guides/index.html', guideContent['how-we-test']?.en.intro ?? ''],
  ]);
  for (const site of ['shell', 'tool'] as const) {
    const found = checkBuild(site, files, production);
    expect(found).toEqual(
      expect.arrayContaining([problem('en/index.html'), problem('assets/fr.js')]),
    );
    expect(found).toContain(
      'en/guides/index.html has the guide "how-we-test", which is not published yet',
    );
    expect(found).not.toContain(problem('assets/de.js'));
    expect(checkBuild(site, files, config).join()).not.toContain('new home page');
  }
});
