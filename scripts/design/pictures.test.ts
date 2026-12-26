import { readFileSync } from 'node:fs';
import { locales } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { readSettings } from '../deploy/targets.ts';
import { digest, pictures, PICTURES, recordedPictures } from './picture-pages.ts';

const recorded = recordedPictures();

describe('the committed pictures', () => {
  test('are made for the name of the public site', () => {
    expect(recorded.name).toBe(readSettings().SITE_NAME);
  });

  test('are the icons, and two pictures for sharing in every language: with the name and without', () => {
    const shared = Object.keys(locales).flatMap((locale) => [`share-${locale}`, `plain-${locale}`]);
    expect(Object.keys(recorded.pictures).sort()).toEqual(
      [
        'app-192',
        'app-512',
        'app-maskable-512',
        'apple-touch-icon',
        'favicon-32',
        ...shared,
      ].sort(),
    );
  });

  // Browsers of two computers draw a picture a little differently, so its source is compared.
  test.each(pictures(recorded.name))('$id matches its source and its file', ({ id, html }) => {
    const { source, file } = recorded.pictures[id] ?? {};
    expect(source, 'run "pnpm pictures:build"').toBe(digest(html));
    expect(file).toBe(digest(readFileSync(new URL(`${id}.png`, PICTURES))));
  });
});
