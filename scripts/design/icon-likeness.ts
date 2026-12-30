import { chromium, type Page } from '@playwright/test';
import { toolIcons, type ToolIcon } from '@pdf-tools/tools';

/**
 * How alike two icons are, as people see them in a list: each is drawn at 20 px, and the ink that both
 * have is divided by the ink that either has. 1 is the same picture, 0 has nothing in common.
 */
export interface Likeness {
  readonly pair: readonly [string, string];
  readonly alike: number;
}

export async function likenessOf(
  page: Page,
  icons: Readonly<Record<string, ToolIcon>>,
  size = 20,
): Promise<Likeness[]> {
  const inks = await page.evaluate(
    ({ list, side }) =>
      list.map(({ path, solid }) => {
        const canvas = document.createElement('canvas');
        canvas.width = side;
        canvas.height = side;
        const context = canvas.getContext('2d');
        if (context === null) throw new Error('No canvas');
        context.scale(side / 24, side / 24);
        context.lineWidth = 2;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.stroke(new Path2D(path));
        if (solid !== undefined) context.fill(new Path2D(solid), 'evenodd');
        const { data } = context.getImageData(0, 0, side, side);
        return Array.from({ length: side * side }, (_, at) => (data[at * 4 + 3] ?? 0) / 255);
      }),
    { list: Object.values(icons).map(({ path, solid }) => ({ path, solid })), side: size },
  );
  const ids = Object.keys(icons);
  return ids
    .flatMap((first, at) =>
      ids.slice(at + 1).map((second, further) => {
        const one = inks[at] ?? [];
        const other = inks[at + 1 + further] ?? [];
        const sum = (of: (a: number, b: number) => number) =>
          one.reduce((total, ink, place) => total + of(ink, other[place] ?? 0), 0);
        return { pair: [first, second] as const, alike: sum(Math.min) / sum(Math.max) };
      }),
    )
    .sort((a, b) => b.alike - a.alike);
}

/** node scripts/design/icon-likeness.ts [how many of the nearest pairs to show] */
if (import.meta.main) {
  const browser = await chromium.launch();
  try {
    const all = await likenessOf(await browser.newPage(), toolIcons);
    const shown = Number(process.argv[2] ?? 15);
    console.log(`${String(all.length)} pairs at 20 px. The nearest:`);
    for (const { pair, alike } of all.slice(0, shown))
      console.log(`${alike.toFixed(2)}  ${pair.join(' / ')}`);
  } finally {
    await browser.close();
  }
}
