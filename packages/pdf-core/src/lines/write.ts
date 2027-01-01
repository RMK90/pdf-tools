/** A font as the content of a page names it. */
export interface Named {
  readonly name: string;
  readonly size: number;
  readonly step: 1 | 2;
  /** How wide its letters are set, where that is not as in the rest of the instruction. */
  readonly stretch?: number;
}
export interface Written {
  readonly code: number;
  /** Along the line from where the instruction begins, in the units of the text. */
  readonly at: number;
  readonly advance: number;
  readonly font: Named;
}

/** What is less than this share of the size nobody sees, and adds only bytes. */
const LEAST = 0.00002;

/**
 * Shows letters at their places, in the order they are given, and ends where the old instruction ended:
 * what follows it counts from there. "font" is the one that is chosen before and after.
 */
export function showText(
  letters: readonly Written[],
  font: Named,
  stretch: number,
  end: number,
): string {
  const parts: string[] = [];
  let [now, pen, open] = [font, 0, ''];
  const close = () => {
    if (open !== '') parts.push(`[${open}]TJ`);
    open = '';
  };
  const moveTo = (place: number) => {
    const by = place - pen;
    if (Math.abs(by) <= now.size * LEAST) return;
    const unit = (now.size * (now.stretch ?? stretch)) / 1000;
    const number = Number((-by / unit).toFixed(3));
    open += String(number);
    // What was rounded is made good by the next one, and does not add up along the line.
    pen -= number * unit;
  };
  const choose = (next: Named) => {
    if (next === now) return;
    close();
    parts.push(`/${next.name} ${String(Number(next.size.toFixed(6)))} Tf`);
    const [wide, before] = [next.stretch ?? stretch, now.stretch ?? stretch];
    if (wide !== before) parts.push(`${String(Number((wide * 100).toFixed(6)))} Tz`);
    now = next;
  };
  for (const { code, at, advance, font: own } of letters) {
    choose(own);
    moveTo(at);
    const text = code
      .toString(16)
      .padStart(own.step * 2, '0')
      .toUpperCase();
    open = open.endsWith('>') ? `${open.slice(0, -1)}${text}>` : `${open}<${text}>`;
    pen += advance;
  }
  choose(font);
  moveTo(end);
  close();
  return parts.join(' ');
}
