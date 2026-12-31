import { MOST_BYTES } from './qr.ts';

/** What a code leads to. Read on the device alone: no address is asked for, and none is made shorter. */
export interface Linked {
  /** As it goes into the code and below it, in letters that every phone reads alike. */
  readonly link?: string;
  /** Names a sentence of the tool. */
  readonly problem?: 'drawNoLink' | 'drawLongLink';
}

const HAS_SCHEME = /^(?:https?:\/\/|mailto:)/i;
const IS_EMAIL = /^[^\s@:/?#]+@[^\s@:/?#]+\.[^\s@:/?#]+$/;
/** A name with a dot in it, as people type an address, and what may follow. */
const IS_HOST = /^[^\s@:/?#.]+(?:\.[^\s@:/?#.]+)+(?::\d+)?(?:[/?#]\S*)?$/;

export function linkOf(typed: string): Linked {
  const text = typed.trim();
  if (text === '') return {};
  const whole = HAS_SCHEME.test(text)
    ? text
    : IS_EMAIL.test(text)
      ? `mailto:${text}`
      : IS_HOST.test(text)
        ? `https://${text}`
        : '';
  if (/\s/.test(whole) || !URL.canParse(whole)) return { problem: 'drawNoLink' };
  const url = new URL(whole);
  const isWritten =
    url.protocol === 'mailto:' ? url.pathname.includes('@') : /^https?:$/.test(url.protocol);
  if (!isWritten) return { problem: 'drawNoLink' };
  // All of it is ASCII now, so that a letter is a byte.
  return url.href.length > MOST_BYTES ? { problem: 'drawLongLink' } : { link: url.href };
}
