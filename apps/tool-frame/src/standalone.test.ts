import { loadSiteConfig } from '@pdf-tools/config';
import { toolContent } from '@pdf-tools/i18n';
import { frameTools, tools } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { standalonePages } from './standalone.ts';

const template =
  '<!doctype html>\n<html>\n<head><script src="/a.js"></script></head>\n<body><div id="tool"></div></body></html>';
const pages = standalonePages(
  template,
  frameTools(tools, toolContent, ['en', 'ar']),
  loadSiteConfig({ SITE_NAME: 'A <b> & "C"', SHELL_ORIGIN: 'https://shell.example' }),
  'f'.repeat(40),
);

test('makes one page per tool and locale, at the path it has on the shell', () => {
  expect(pages.map(({ path }) => path)).toEqual(['/en/merge-pdf/', '/ar/دمج-ملفات-pdf/']);
});

test('says which tool it is, and keeps the scripts of the frame', () => {
  const [en, ar] = pages.map(({ html }) => html);
  expect(en).toContain('<html lang="en" dir="ltr" data-tool="merge">');
  expect(ar).toContain('<html lang="ar" dir="rtl" data-tool="merge">');
  for (const html of [en, ar]) {
    expect(html).toContain('<script src="/a.js"></script>');
    expect(html).toContain('id="tool"');
  }
});

test('links to the shell page, the other language, the source and the notices', () => {
  const links = [...(pages[0]?.html ?? '').matchAll(/<a [^>]*href="([^"]*)"/g)];
  expect(links.map((match) => match[1])).toEqual([
    'https://shell.example/en/',
    '/ar/%D8%AF%D9%85%D8%AC-%D9%85%D9%84%D9%81%D8%A7%D8%AA-pdf/',
    'https://shell.example/en/merge-pdf/',
    `https://github.com/RMK90/pdf-tools/tree/${'f'.repeat(40)}`,
    '/THIRD_PARTY_NOTICES.txt',
  ]);
});

test('writes text from the config as text', () => {
  expect(pages[0]?.html).toContain('A &lt;b&gt; &amp; &quot;C&quot;');
  expect(pages[0]?.html).not.toContain('<b>');
});
