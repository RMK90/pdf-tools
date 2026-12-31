import type { Block, DocumentBlocks, Run } from '@pdf-tools/reading';
import { halfPoints, onWhite } from '../write/looks.ts';
import { mark, runProperties, type RunProperties } from '../write/xml.ts';
import { isArabicRun, isDigits, scaleOf, type Fonts } from './fonts.ts';
import { runsIn } from './visit.ts';

/** How a run looks in Word. "scale" is the width of its letters in hundredths. */
export interface Look {
  readonly latin: string;
  readonly arabic: string;
  readonly size: number;
  readonly isBold: boolean;
  readonly isItalic: boolean;
  readonly colour: string;
  readonly scale: number;
}

/** What most of the text looks like, and most headings of each level. A run says only what differs. */
export interface Styles {
  readonly body: Look;
  readonly headings: ReadonlyMap<number, Look>;
}

type Letters = ReadonlyMap<string, number>;
const mostOf = (counts: Letters): string | undefined =>
  [...counts].reduce<[string, number] | undefined>(
    (most, one) => (most === undefined || one[1] > most[1] ? one : most),
    undefined,
  )?.[0];

function lookOfMost(runs: readonly Run[], fonts: Fonts, isBody: boolean): Look | undefined {
  const [looks, latin, arabic] = [
    new Map<string, number>(),
    new Map<string, number>(),
    new Map<string, number>(),
  ];
  const add = (counts: Map<string, number>, key: string, letters: number) =>
    counts.set(key, (counts.get(key) ?? 0) + letters);
  for (const run of runs) {
    const letters = run.text.trim().length;
    const { name, scale } = fonts.of(run);
    add(isArabicRun(run) && !isDigits(run) ? arabic : latin, name, letters);
    // Ordinary text is neither bold nor slanted, even where most of a short document is.
    const [isBold, isItalic] = isBody ? [false, false] : [run.isBold, run.isItalic];
    const colour = onWhite(run.colour);
    add(
      looks,
      JSON.stringify({ size: halfPoints(run.size) / 2, isBold, isItalic, colour, scale }),
      letters,
    );
  }
  const most = mostOf(looks);
  if (most === undefined) return undefined;
  const names = {
    latin: mostOf(latin) ?? mostOf(arabic) ?? 'Calibri',
    arabic: mostOf(arabic) ?? 'Arial',
  };
  return { ...names, ...(JSON.parse(most) as Omit<Look, 'latin' | 'arabic'>) };
}

const PLAIN: Look = {
  ...{ latin: 'Calibri', arabic: 'Arial', size: 11, isBold: false, isItalic: false },
  ...{ colour: '000000', scale: 100 },
};

export function stylesOf({ pages }: DocumentBlocks, fonts: Fonts): Styles {
  const body: Run[] = [];
  const headings = new Map<number, Run[]>();
  const visit = (block: Block) => {
    if (block.kind === 'table') for (const { blocks } of block.rows.flat()) blocks.forEach(visit);
    else if (block.kind === 'heading')
      headings.set(block.level, [...(headings.get(block.level) ?? []), ...block.runs]);
    else body.push(...runsIn(block));
  };
  for (const { sections } of pages) for (const { blocks } of sections) blocks.forEach(visit);
  const own =
    lookOfMost(body, fonts, true) ?? lookOfMost([...headings.values()].flat(), fonts, true);
  const base = own ?? PLAIN;
  return {
    body: base,
    headings: new Map(
      [...headings].map(
        ([level, runs]) => [level, lookOfMost(runs, fonts, false) ?? base] as const,
      ),
    ),
  };
}

const fontsXml = (names: Readonly<Record<string, string>>) =>
  Object.keys(names).length === 0
    ? ''
    : `<w:rFonts${Object.entries(names)
        .map(([slot, name]) => ` w:${slot}="${name}"`)
        .join('')}/>`;

/** What a look says beside another one, or all of it. Arabic letters have marks of their own (bCs, szCs). */
export function lookProperties(own: Look, base: Look | undefined): RunProperties {
  const differs = (what: keyof Look) => base === undefined || own[what] !== base[what];
  const onOff = (is: boolean, isOther: boolean, name: string) =>
    !isOther || (base === undefined && !is) ? '' : is ? mark(name) : mark(name, '0');
  const half = halfPoints(own.size);
  const [isBold, isItalic, isSize] = [differs('isBold'), differs('isItalic'), differs('size')];
  return {
    rFonts: fontsXml({
      ...(differs('latin') ? { ascii: own.latin, hAnsi: own.latin, eastAsia: own.latin } : {}),
      ...(differs('arabic') ? { cs: own.arabic } : {}),
    }),
    b: onOff(own.isBold, isBold, 'b'),
    bCs: onOff(own.isBold, isBold, 'bCs'),
    i: onOff(own.isItalic, isItalic, 'i'),
    iCs: onOff(own.isItalic, isItalic, 'iCs'),
    color: differs('colour') ? mark('color', own.colour) : '',
    w: differs('scale') && (base !== undefined || own.scale !== 100) ? mark('w', own.scale) : '',
    sz: isSize ? mark('sz', half) : '',
    szCs: isSize ? mark('szCs', half) : '',
  };
}

/** What a run says about its look. On no shade, light letters are written black: nobody would see them. */
export function runLook(
  run: Run,
  fonts: Fonts,
  base: Look,
  on: { hasGround: boolean; fit: number },
): Look {
  const { name, scale } = fonts.of(run);
  const isArabic = isArabicRun(run);
  return {
    latin: isArabic && !isDigits(run) ? base.latin : name,
    arabic: isArabic ? name : base.arabic,
    size: halfPoints(run.size) / 2,
    isBold: run.isBold,
    isItalic: run.isItalic,
    colour: on.hasGround ? run.colour : onWhite(run.colour),
    scale: scaleOf(scale, on.fit),
  };
}

export const runXml = (look: Look, base: Look | undefined, more: RunProperties = {}): string =>
  runProperties({ ...lookProperties(look, base), ...more });
