/** A piece of the content of a page: operators and what they work on, as bytes. */
export interface Token {
  readonly kind: 'number' | 'name' | 'string' | 'hex' | 'mark' | 'word';
  readonly start: number;
  readonly end: number;
}

/** "start" is where its first operand begins. A picture inside the content is one operator, "BI". */
export type OnOperator = (
  operator: string,
  operands: readonly Token[],
  start: number,
  end: number,
) => void;

const isWhite = (value: number | undefined) =>
  value === 32 || value === 10 || value === 13 || value === 9 || value === 0 || value === 12;
/** ( ) < > [ ] { } / % */
const DELIMITERS = new Set([40, 41, 60, 62, 91, 93, 123, 125, 47, 37]);
const isRegular = (value: number | undefined) =>
  value !== undefined && !isWhite(value) && !DELIMITERS.has(value);

export function readOperators(content: Uint8Array, onOperator: OnOperator): void {
  let operands: Token[] = [];
  let start = -1;
  for (let at = 0; at < content.length;) {
    const token = tokenAt(content, at);
    if (token === undefined) return;
    at = token.end;
    if (start < 0) start = token.start;
    if (token.kind !== 'word') {
      operands.push(token);
      continue;
    }
    const word = latin(content, token.start, token.end);
    if (word === 'true' || word === 'false' || word === 'null') {
      operands.push(token);
      continue;
    }
    // The entries of the picture follow "BI", up to "ID" and its data.
    if (word === 'BI') continue;
    if (word === 'ID') at = afterPicture(content, at);
    onOperator(word === 'ID' ? 'BI' : word, operands, start, at);
    operands = [];
    start = -1;
  }
}

function tokenAt(content: Uint8Array, from: number): Token | undefined {
  let start = from;
  for (; start < content.length; start++) {
    if (isWhite(content[start])) continue;
    if (content[start] !== 37) break;
    while (start < content.length && content[start] !== 10 && content[start] !== 13) start++;
  }
  if (start >= content.length) return undefined;
  const value = content[start] ?? 0;
  const next = content[start + 1];
  if (value === 40) return { kind: 'string', start, end: afterString(content, start) };
  if ((value === 60 && next === 60) || (value === 62 && next === 62))
    return { kind: 'mark', start, end: start + 2 };
  if (value === 60) {
    const close = content.indexOf(62, start);
    return { kind: 'hex', start, end: close < 0 ? content.length : close + 1 };
  }
  if (value !== 47 && !isRegular(value)) return { kind: 'mark', start, end: start + 1 };
  let end = start + 1;
  while (isRegular(content[end])) end++;
  if (value === 47) return { kind: 'name', start, end };
  // Digits, signs and points.
  const isNumber = (value >= 48 && value <= 57) || value === 43 || value === 45 || value === 46;
  return { kind: isNumber ? 'number' : 'word', start, end };
}

function afterString(content: Uint8Array, start: number): number {
  let depth = 0;
  for (let at = start; at < content.length; at++) {
    const value = content[at];
    if (value === 92) at++;
    else if (value === 40) depth++;
    else if (value === 41 && --depth === 0) return at + 1;
  }
  return content.length;
}

/** The data may hold any bytes, also "EI". What follows its real end is text. */
function afterPicture(content: Uint8Array, from: number): number {
  for (let at = from + 1; at < content.length; at++) {
    if (content[at] !== 69 || content[at + 1] !== 73 || !isWhite(content[at - 1])) continue;
    const after = content.subarray(at + 2, at + 14);
    if (after.length > 0 && !isWhite(after[0])) continue;
    if (after.every((value) => isWhite(value) || (value >= 32 && value < 127))) return at + 2;
  }
  return content.length;
}

export function latin(content: Uint8Array, start = 0, end = content.length): string {
  let text = '';
  for (let at = start; at < end; at += 8192)
    text += String.fromCharCode(...content.subarray(at, Math.min(at + 8192, end)));
  return text;
}

export const numberOf = (content: Uint8Array, token: Token | undefined) =>
  token === undefined ? 0 : Number.parseFloat(latin(content, token.start, token.end)) || 0;

/** Without the slash, and with "#20" and its like as the letters they stand for. */
export const nameOf = (content: Uint8Array, { start, end }: Token) =>
  plainName(latin(content, start + 1, end));
const plainName = (name: string) =>
  name.replace(/#([0-9A-Fa-f]{2})/g, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  );

/** Every name in the content, and more: also what only looks like one, in strings and data. */
export function namesIn(content: Uint8Array): Set<string> {
  const names = new Set<string>();

  for (const [, name = ''] of latin(content).matchAll(/\/([^\0\s/<>()[\]{}%]+)/g))
    names.add(plainName(name));
  return names;
}

const ESCAPES: Readonly<Record<number, number>> = { 110: 10, 114: 13, 116: 9, 98: 8, 102: 12 };

/** The bytes that a string stands for. */
export function stringBytes(content: Uint8Array, { kind, start, end }: Token): number[] {
  if (kind === 'hex') {
    const digits = latin(content, start + 1, end - 1).replace(/[^0-9A-Fa-f]/g, '');
    return Array.from({ length: Math.ceil(digits.length / 2) }, (_, at) =>
      Number.parseInt(digits.slice(at * 2, at * 2 + 2).padEnd(2, '0'), 16),
    );
  }
  const bytes: number[] = [];
  for (let at = start + 1; at < end - 1; at++) {
    const value = content[at] ?? 0;
    if (value !== 92) {
      bytes.push(value);
      continue;
    }
    const next = content[++at] ?? 0;
    if (next >= 48 && next <= 55) {
      let code = next - 48;
      for (let more = 0; more < 2; more++) {
        const digit = content[at + 1] ?? 0;
        if (digit < 48 || digit > 55) break;
        code = code * 8 + digit - 48;
        at++;
      }
      bytes.push(code & 255);
    } else if (next === 13) {
      if (content[at + 1] === 10) at++;
    } else if (next !== 10) bytes.push(ESCAPES[next] ?? next);
  }
  return bytes;
}

export interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Puts texts in the place of parts. The parts are in order and do not overlap. */
export function edited(content: Uint8Array, edits: readonly Edit[]): Uint8Array {
  const parts: Uint8Array[] = [];
  let at = 0;
  for (const { start, end, text } of edits) {
    parts.push(
      content.subarray(at, start),
      Uint8Array.from(text, (sign) => sign.charCodeAt(0)),
    );
    at = end;
  }
  parts.push(content.subarray(at));
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let to = 0;
  for (const part of parts) {
    all.set(part, to);
    to += part.length;
  }
  return all;
}

const LABELS = new Set(['ActualText', 'Alt', 'E']);

/** Takes out what repeats the words of a page for copying and for screen readers. */
export function withoutLabels(content: Uint8Array): Uint8Array {
  if (![...LABELS].some((label) => namesIn(content).has(label))) return content;
  const edits: Edit[] = [];
  readOperators(content, (operator, operands) => {
    if (operator !== 'BDC' && operator !== 'DP') return;
    for (const [at, token] of operands.entries()) {
      const value = operands[at + 1];
      if (token.kind !== 'name' || value === undefined) continue;
      if (!LABELS.has(nameOf(content, token)) || !['string', 'hex'].includes(value.kind)) continue;
      edits.push({ start: token.start, end: value.end, text: ' ' });
    }
  });
  return edited(content, edits);
}

const PAINTS = {
  fill: new Set(['f', 'F', 'f*', 'B', 'B*', 'b', 'b*', 'Tj', 'TJ', "'", '"', 'Do', 'BI']),
  stroke: new Set(['S', 's', 'B', 'B*', 'b', 'b*', 'Tj', 'TJ', "'", '"']),
} as const;
const SETS_COLOUR = { fill: /^(?:g|rg|k|cs|scn?)$/, stroke: /^(?:G|RG|K|CS|SCN?)$/ } as const;

/**
 * A pattern can hold words. When the shape that it filled was taken out, the content still chooses
 * the pattern and so keeps it in the file. Chooses black instead, where nothing is painted with it.
 */
export function withoutIdlePatterns(content: Uint8Array): Uint8Array {
  interface Choice {
    readonly edit: Edit;
    isUsed: boolean;
  }
  type State = Readonly<Record<'fill' | 'stroke', Choice | undefined>>;
  const choices: Choice[] = [];
  const saved: State[] = [];
  let state: State = { fill: undefined, stroke: undefined };
  readOperators(content, (operator, operands, start, end) => {
    if (operator === 'q') saved.push(state);
    if (operator === 'Q') state = saved.pop() ?? state;
    for (const way of ['fill', 'stroke'] as const) {
      const now = state[way];
      if (now !== undefined && PAINTS[way].has(operator)) now.isUsed = true;
      if (!SETS_COLOUR[way].test(operator)) continue;
      const isPattern = operator.toLowerCase() === 'scn' && operands.at(-1)?.kind === 'name';
      const text = way === 'fill' ? '0 g' : '0 G';
      const choice = isPattern ? { edit: { start, end, text }, isUsed: false } : undefined;
      if (choice !== undefined) choices.push(choice);
      state = { ...state, [way]: choice };
    }
  });
  const idle = choices.filter(({ isUsed }) => !isUsed).map(({ edit }) => edit);
  return idle.length === 0 ? content : edited(content, idle);
}
