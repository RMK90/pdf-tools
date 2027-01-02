/** A size that somebody typed, in any language of the site: "200 KB", "1,5 Mo", "٢٠٠ كيلوبايت". */
export interface AskedSize {
  /** As the pages for exact sizes are called in the registry: "200kb", "2mb", "1500kb". */
  readonly id: string;
  readonly amount: number;
  readonly unit: 'kb' | 'mb';
  /** What was typed beside it. */
  readonly rest: string;
}

const KILO =
  'kilo[- ]?(?:bytes?|octets?)|kilos?|ki?[bo]s?|k|\u0643\u064a\u0644\u0648 ?\u0628\u0627\u064a\u062a|\u0643\u064a\u0644\u0648|\u0643\\.? ?\u0628\\.?';
const MEGA =
  'mega[- ]?(?:bytes?|octets?)|megas?|mi?[bo]s?|m|\u0645\u064a[\u062c\u063a\u0642\u06af]\u0627 ?\u0628\u0627\u064a\u062a|\u0645\u064a[\u062c\u063a\u0642\u06af]\u0627|\u0645\\.? ?\u0628\\.?';
/** Thousands in groups of three, or a number with one decimal part. */
const NUMBER = '\\d{1,3}(?:[ .,]\\d{3})+(?!\\d)|\\d+(?:[.,]\\d+)?';
const SIZE = new RegExp(`(?<![\\d.,])(${NUMBER})[ -]*(?:(${KILO})|(${MEGA}))(?![\\p{L}\\d])`, 'u');

/** What the tools for a size take: up to 500 MB, in whole kilobytes. */
const MOST_KB = 500_000;

export function sizeIn(typed: string): AskedSize | undefined {
  const text = typed
    .normalize('NFKD')
    .replace(/[\p{M}\u0640]/gu, '')
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replaceAll('\u066B', '.')
    .replaceAll('\u066C', ',')
    .toLowerCase();
  const found = SIZE.exec(text);
  if (found === null) return undefined;
  const [all, number = '', kilo] = found;
  const isGrouped = /^\d{1,3}(?:[ .,]\d{3})+$/.test(number);
  const amount = Number(isGrouped ? number.replace(/[ .,]/g, '') : number.replace(',', '.'));
  const kilobytes = Math.round(kilo === undefined ? amount * 1000 : amount);
  if (kilobytes < 1 || kilobytes > MOST_KB) return undefined;
  const isWhole = kilobytes % 1000 === 0;
  const own = isWhole ? kilobytes / 1000 : kilobytes;
  const unit = isWhole ? 'mb' : 'kb';
  return {
    id: `${String(own)}${unit}`,
    amount: own,
    unit,
    rest: `${text.slice(0, found.index)} ${text.slice(found.index + all.length)}`,
  };
}
