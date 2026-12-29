import { PdfWriter } from './pdf.ts';

export interface Run {
  readonly text: string;
  readonly dir: 'ltr' | 'rtl';
}

export interface Line {
  /** What a reader would type: the runs joined in logical order. */
  readonly source: string;
  readonly base: 'ltr' | 'rtl';
  readonly runs: readonly Run[];
}

const rtl = (text: string): Run => ({ text, dir: 'rtl' });
const ltr = (text: string): Run => ({ text, dir: 'ltr' });
const line = (base: Line['base'], ...runs: Run[]): Line => ({
  source: runs.map((run) => run.text).join(''),
  base,
  runs,
});

/** Runs are split by hand the way the Unicode bidirectional algorithm would split them. */
export const arabicLines: readonly Line[] = [
  line('rtl', rtl('هذا نص عربي بسيط للاختبار')),
  line('rtl', rtl('لا يمكن إلغاء الطلب الآن')),
  line('rtl', rtl('كَتَبَ مُحَمَّدٌ الرِّسَالَةَ')),
  line('rtl', rtl('رقم الفاتورة '), ltr('12345'), rtl(' والمبلغ '), ltr('1,250.75'), rtl(' دينار')),
  line('rtl', rtl('الصفحة '), ltr('١٢٣'), rtl(' من '), ltr('٤٥٦')),
  line('rtl', rtl('افتح ملف '), ltr('PDF'), rtl(' باستخدام '), ltr('Chrome'), rtl(' الآن')),
  line('ltr', ltr('The word '), rtl('مرحبا'), ltr(' means hello')),
];

/** Presentation forms of each letter or lam-alef pair: isolated, final, initial, medial. */
const forms = new Map<string, string[]>();
for (let code = 0xfe80; code <= 0xfefc; code++) {
  const form = String.fromCharCode(code);
  const base = form.normalize('NFKC');
  forms.set(base, [...(forms.get(base) ?? []), form]);
}

const isMark = (text: string) => /^\p{Mn}$/u.test(text);

/** Replaces letters with the glyph a font would show, one entry per glyph, in logical order. */
export function shape(text: string): string[] {
  const units = text.match(/ل[اأإآ]|[\s\S]/gu) ?? [];
  const joinsNext = (unit: string | undefined) => (forms.get(unit ?? '')?.length ?? 0) === 4;
  const joinsPrevious = (unit: string | undefined) => (forms.get(unit ?? '')?.length ?? 0) >= 2;
  const neighbour = (index: number, step: 1 | -1) => {
    let at = index + step;
    while (isMark(units[at] ?? '')) at += step;
    return units[at];
  };
  return units.map((unit, index) => {
    const [isolated = unit, final, initial, medial] = forms.get(unit) ?? [];
    const before = joinsPrevious(unit) && joinsNext(neighbour(index, -1));
    const after = joinsNext(unit) && joinsPrevious(neighbour(index, 1));
    return (before && after ? medial : before ? final : after ? initial : isolated) ?? isolated;
  });
}

/** Glyphs from left to right, as they are drawn on the page. */
export function visualGlyphs({ base, runs }: Pick<Line, 'base' | 'runs'>): string[] {
  const drawn = runs.map(({ text, dir }) =>
    dir === 'rtl' ? shape(text).reverse() : Array.from(text),
  );
  return (base === 'rtl' ? drawn.reverse() : drawn).flat();
}

/** How a file can lose its text while its page looks right, see docs/studies/arabic-text.md. */
export interface Broken {
  /** What the table of the font says for a glyph, or undefined when it says nothing. */
  readonly maps?: (glyph: string) => string | undefined;
  /** Room after every glyph, in thousandths of its size. */
  readonly gap?: number;
  /** Each glyph is placed for itself, beginning at the right, as a pen would write. */
  readonly isFromRight?: true;
  /** Letters that are drawn as a shape and its dots, two signs under one label for copying (`ActualText`). */
  readonly dotted?: string;
  /** A label around each letter whose table names its shape, which repeats what the table says. */
  readonly isLabelled?: true;
}

/**
 * A page with one line of text per entry, drawn in visual order as real producers do.
 *
 * "letters": the font maps each glyph back to plain letters, as current software writes it.
 * "presentation": the font maps glyphs to presentation forms, as older software writes it.
 *
 * The font is not embedded. Text extraction depends on the mapping, not on the outlines.
 */
export function* generateArabicPdf(
  lines: readonly Line[],
  mapping: 'letters' | 'presentation',
  { maps, gap, isFromRight }: Broken = {},
): Generator<Uint8Array> {
  const visual = lines.map(visualGlyphs);
  const glyphs = [...new Set(visual.flat())];
  const hex = (text: string) =>
    [...Array(text.length).keys()].map((at) => hex4(text.charCodeAt(at))).join('');
  const usual = (glyph: string) => (mapping === 'letters' ? glyph.normalize('NFKC') : glyph);
  const entries = glyphs.flatMap((glyph, index) => {
    const target = (maps ?? usual)(glyph);
    return target === undefined ? [] : [`<${hex4(index + 1)}> <${hex(target)}>`];
  });
  const cmap = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${String(entries.length)} beginbfchar\n${entries.join('\n')}\nendbfchar
endcmap end end`;
  if (entries.length > 100) throw new Error('A bfchar block holds at most 100 entries');

  const shows = visual.map((line, index) => {
    const codes = line.map((glyph) => hex4(glyphs.indexOf(glyph) + 1));
    const y = String(720 - index * 40);
    if (isFromRight)
      return codes
        .map((code, at) => `1 0 0 1 ${String(60 + at * 9)} ${y} Tm <${code}> Tj`)
        .reverse()
        .join('\n');
    if (gap !== undefined)
      return `1 0 0 1 60 ${y} Tm [${codes.map((code) => `<${code}>`).join(String(-gap))}] TJ`;
    return `1 0 0 1 60 ${y} Tm <${codes.join('')}> Tj`;
  });
  const marks = glyphs.flatMap((glyph, index) =>
    isMark(glyph) ? [`${String(index + 1)} [0]`] : [],
  );

  const writer = new PdfWriter();
  yield writer.start();
  yield writer.object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  yield writer.object(2, '<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
  yield writer.object(
    3,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F 5 0 R >> >> >>',
  );
  yield writer.stream(4, '', Buffer.from(`BT /F 18 Tf ${shows.join('\n')} ET`));
  yield writer.object(
    5,
    '<< /Type /Font /Subtype /Type0 /BaseFont /Synthetic /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 8 0 R >>',
  );
  yield writer.object(
    6,
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Synthetic /FontDescriptor 7 0 R /DW 500 ' +
      `/W [${marks.join(' ')}] /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> >>`,
  );
  yield writer.object(
    7,
    '<< /Type /FontDescriptor /FontName /Synthetic /Flags 4 /FontBBox [0 -200 1000 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>',
  );
  yield writer.stream(8, '', Buffer.from(cmap));
  yield writer.end();
}

const hex4 = (value: number) => value.toString(16).toUpperCase().padStart(4, '0');
