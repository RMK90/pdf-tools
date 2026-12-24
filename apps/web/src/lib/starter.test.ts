import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { withStarter } from './starter.ts';

const own = (name: string) => `<script type="module" src="/_astro/${name}.js"></script>`;
const data = '<script type="application/ld+json">{"a":1}</script>';

test('the scripts of a page start from one small script, whose hash is known', () => {
  const { html, hash } = withStarter(
    `<head>${data}</head><body>${own('a')}<p>x</p>${own('b')}</body>`,
  );
  const [, code = ''] = /<script>([^<]*)<\/script><\/body>$/.exec(html) ?? [];
  expect(code).toContain('["/_astro/a.js","/_astro/b.js"]');
  expect(hash).toBe(`sha256-${createHash('sha256').update(code).digest('base64')}`);
  expect(html).toBe(`<head>${data}</head><body><p>x</p><script>${code}</script></body>`);
});

test('a page with the same scripts has the same hash', () => {
  const page = (text: string) => withStarter(`<body>${own('a')}${text}</body>`);
  expect(page('one').hash).toBe(page('two').hash);
  expect(page('one').hash).not.toBe(withStarter(`<body>${own('b')}</body>`).hash);
});

test.each([
  ['a script of another kind', '<body><script>run()</script></body>'],
  [
    'a script from elsewhere',
    '<body><script type="module" src="https://a.example/x.js"></script></body>',
  ],
  ['no script at all', '<body><p>x</p></body>'],
])('%s is an error, since the policy would leave it out', (_name, html) => {
  expect(() => withStarter(html)).toThrow(/script/);
});
