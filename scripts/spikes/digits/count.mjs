import { recognisedPage } from '../../../apps/tool-frame/src/recognise/page.ts';
import { tidy } from '../ocr/score.ts';

/**
 * What a word says, for comparing: only the value of its digits, not which digits they are. WHO writes the
 * point of a number as a low quotation mark, which looks like a comma. All such signs count as one here,
 * unlike in "reader.mjs", where 426 numbers with it can only be right without it.
 */
const COMMA = /(?<=\p{Nd})[‚٫٬،,](?=\p{Nd})/gu;
export const key = (text) => tidy(text.replaceAll(COMMA, ',')).replaceAll(' ', '');
export const isEastern = (text) => /[٠-٩]/.test(text);
export const isWestern = (text) => /[0-9]/.test(text) && !isEastern(text);

/** The words read that lie mostly over a place of the page as it was, in the order they are read. */
export function wordsAt(lines, [left, top, right, bottom]) {
  return lines.flatMap(({ isLtr, words }) =>
    words.flatMap((word) => {
      const [l, t, r, b] = word.source;
      const [wide, high] = [
        Math.min(r, right) - Math.max(l, left),
        Math.min(b, bottom) - Math.max(t, top),
      ];
      const smaller = Math.min((r - l) * (b - t), (right - left) * (bottom - top));
      return wide > 0 && high > 0 && (wide * high) / smaller > 0.5 ? [{ ...word, isLtr }] : [];
    }),
  );
}
/** As the tool gives it: ranges are turned to what was typed. */
export const typed = (word) =>
  recognisedPage([{ isLtr: word.isLtr, baseline: word.bbox, words: [word] }], {
    page: 0,
    size: [1, 1],
    picture: { width: 1, height: 1 },
    slant: 0,
    unread: 0,
    language: 'ar',
  }).lines[0]?.words[0].text ?? '';
export const textAt = (lines, box) => key(wordsAt(lines, box).map(typed).join(' '));
