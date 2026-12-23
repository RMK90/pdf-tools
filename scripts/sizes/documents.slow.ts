import { expect, test } from 'vitest';
import stored from '../../packages/i18n/src/content/measured/documents.json' with { type: 'json' };
import { measureDocuments } from './documents.ts';
import { TOLERANCE } from './plan.ts';

const isNear = (a: number, b: number) => Math.abs(a - b) <= b * TOLERANCE.share;

test('documents still come to what the pages for an exact size say', async () => {
  const { documents, pagePictures } = await measureDocuments();
  expect(documents.map(({ kind, target, pages }) => [kind, target, pages])).toEqual(
    stored.documents.map(({ kind, target, pages }) => [kind, target, pages]),
  );
  const changed = documents.filter((found, at) => {
    const known = stored.documents[at];
    return !(
      known &&
      known.reached === found.reached &&
      isNear(found.before, known.before) &&
      isNear(found.after, known.after) &&
      Math.abs((found.dpi ?? 0) - (known.dpi ?? 0)) <= TOLERANCE.dpi
    );
  });
  expect(changed, 'run "pnpm sizes:measure" and read the pages again').toEqual([]);

  const shapes = (all: readonly (typeof stored.pagePictures)[number][]) =>
    all.map((one) => ({ ...one, bytes: 0 }));
  expect(shapes(pagePictures)).toEqual(shapes(stored.pagePictures));
  const others = pagePictures.filter(
    ({ bytes }, at) => !isNear(bytes, stored.pagePictures[at]?.bytes ?? 0),
  );
  expect(others).toEqual([]);
});
