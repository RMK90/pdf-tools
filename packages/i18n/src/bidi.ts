const FIRST_STRONG_ISOLATE = '\u2068';
const POP_DIRECTIONAL_ISOLATE = '\u2069';

/**
 * Keeps an inserted value (a file name, size or number) from disturbing the direction of the text
 * around it. For plain text only, such as attributes and document titles. In HTML, use <bdi>.
 */
export function isolate(value: string): string {
  // Embedding, override and isolate controls inside the value could end the isolate early.
  const safe = value.replace(/[\u202A-\u202E\u2066-\u2069]/g, '');
  return `${FIRST_STRONG_ISOLATE}${safe}${POP_DIRECTIONAL_ISOLATE}`;
}
