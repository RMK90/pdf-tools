import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

test('a search engine finds its value on the pages, once it is set', () => {
  const page = (folder: string) => readFileSync(path.resolve(folder, 'en/index.html'), 'utf8');
  expect(page('apps/web/dist-production')).toContain(
    '<meta name="google-site-verification" content="example-google">',
  );
  expect(page('apps/web/dist-production')).not.toContain('msvalidate.01');
  expect(page('apps/web/dist')).not.toContain('google-site-verification');
});
