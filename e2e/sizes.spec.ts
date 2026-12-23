import { expect, test } from '@playwright/test';
import stored from '../packages/i18n/src/content/measured/pictures.json' with { type: 'json' };
import { measurePictures } from '../scripts/sizes/pictures.ts';
import { PICTURE_TOLERANCE } from '../scripts/sizes/plan.ts';
import { config } from './site.ts';

/** The pages for an exact size say what a photograph comes to. This measures it again. */
test('photographs still come to what the pages for an exact size say', async ({ browser }, {
  project,
}) => {
  test.skip(project.name === 'mobile', 'the same browser as the desktop profile');
  // About ten versions of twelve megapixels for each of seven sizes and two photographs.
  test.setTimeout(400_000);
  const { photo, wide, pictures, formats } = await measurePictures(browser, config.origins.shell);
  expect({ photo, wide }).toEqual({ photo: stored.photo, wide: stored.wide });
  expect(pictures.map(({ kind, target }) => [kind, target])).toEqual(
    stored.pictures.map(({ kind, target }) => [kind, target]),
  );
  const isNear = (a: number, b: number) => Math.abs(a - b) <= b * PICTURE_TOLERANCE.share;
  const changed = pictures.filter((found, at) => {
    const known = stored.pictures[at];
    return !(
      known &&
      isNear(found.width, known.width) &&
      isNear(found.height, known.height) &&
      // At 480 by 640 nothing holds the file to a size, so each browser makes its own.
      (found.target === '480x640' || isNear(found.after, known.after)) &&
      Math.abs(found.quality - known.quality) <= PICTURE_TOLERANCE.quality
    );
  });
  expect(changed, 'run "pnpm sizes:measure" and read the pages again').toEqual([]);
  // A WebP is made by the browser under test, and its size is that browser's choice.
  const kept = formats.filter(({ format }) => format !== 'webp');
  for (const { format, before, pdf } of kept) {
    const known = stored.formats.find((one) => one.format === format);
    expect(isNear(before, known?.before ?? 0) && isNear(pdf, known?.pdf ?? 0), format).toBe(true);
  }
});
