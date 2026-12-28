import { inflateSync } from 'node:zlib';

/**
 * Reads a PDF without the engine: every object as it stands in the file, every stream unpacked. It
 * shares no code with what it checks, and looks at everything, also at what no page shows.
 */
export interface FoundObject {
  readonly number: number;
  /** The object without its stream, one letter for each byte. */
  readonly body: string;
  readonly data?: Buffer;
}

export function readObjects(file: Uint8Array): FoundObject[] {
  const bytes = Buffer.from(file);
  const all = bytes.toString('latin1');
  const objects: FoundObject[] = [];
  for (const match of all.matchAll(/(?:^|[\r\n])(\d+) 0 obj\b/g)) {
    const from = match.index + match[0].length;
    const number = Number(match[1]);
    const [end, stream] = [all.indexOf('endobj', from), all.indexOf('stream', from)];
    if (stream < 0 || (end >= 0 && end < stream)) {
      objects.push({ number, body: all.slice(from, end) });
      continue;
    }
    const body = all.slice(from, stream);
    const start = stream + (all.startsWith('stream\r\n', stream) ? 8 : 7);
    const length = Number(/\/Length (\d+)(?! \d+ R)/.exec(body)?.[1] ?? 0);
    const raw = bytes.subarray(start, start + length);
    const data = /\/Filter\s*\[?\s*\/FlateDecode/.test(body) ? inflateSync(raw) : raw;
    objects.push({ number, body, data });
  }
  return objects;
}

/** Strings of a body or of a content stream, as text. */
function* stringsIn(content: string): Generator<string> {
  for (let at = 0; at < content.length; at++) {
    if (content[at] === '(') {
      let [depth, text] = [1, ''];
      while (++at < content.length) {
        const sign = content[at] ?? '';
        if (sign === '\\') {
          const octal = /^[0-7]{1,3}/.exec(content.slice(at + 1, at + 4))?.[0];
          if (octal === undefined) text += content[++at] ?? '';
          else {
            text += String.fromCharCode(Number.parseInt(octal, 8));
            at += octal.length;
          }
          continue;
        }
        if (sign === '(') depth++;
        if (sign === ')' && --depth === 0) break;
        text += sign;
      }
      yield text;
    } else if (content[at] === '<' && content[at + 1] !== '<') {
      const end = content.indexOf('>', at);
      const digits = content.slice(at + 1, end).replace(/\s/g, '');
      if (/^[0-9A-Fa-f]*$/.test(digits)) yield Buffer.from(digits, 'hex').toString('latin1');
      if (end < 0) return;
      at = end;
    } else if (content[at] === '<') at++;
  }
}

const utf16 = (text: string) =>
  Array.from(text, (sign) => {
    const code = sign.charCodeAt(0);
    return String.fromCharCode(code >> 8, code & 255);
  }).join('');

/**
 * Every place that holds the words, by the number of the object: as bytes, in strings, in strings
 * as UTF-16, and in the letters of a content stream put together.
 */
export function whereIs(file: Uint8Array, words: string): string[] {
  const places: string[] = [];
  const has = (text: string) => text.includes(words) || text.includes(utf16(words));
  for (const { number, body, data } of readObjects(file)) {
    const kind = /\/(?:Subtype|Type)\s*\/(\w+)/.exec(body)?.[1] ?? '';
    const at = `${String(number)} ${kind}`.trim();
    if (has(body) || has([...stringsIn(body)].join('\n'))) places.push(`${at} object`);
    if (data === undefined) continue;
    const content = data.toString('latin1');
    if (has(content) || has([...stringsIn(content)].join(''))) places.push(`${at} stream`);
  }
  return places;
}

/** Objects with a long run of one value: a picture that keeps its secret half. */
export function whereIsGrey(file: Uint8Array, grey: number): number[] {
  const run = Buffer.alloc(60, grey);
  return readObjects(file).flatMap(({ number, data }) =>
    data?.includes(run) === true ? [number] : [],
  );
}

/** What the pages still write, whether it can be seen or not: all strings beside a font. */
export const written = (file: Uint8Array): string =>
  readObjects(file)
    .filter(({ body }) => !/\/(?:Length1|Subtype|Type)\b/.test(body))
    .map(({ data }) => data?.toString('latin1') ?? '')
    .filter((content) => /\bBT\b[^]*\bTf\b/.test(content))
    .map((content) => [...stringsIn(content)].join(''))
    .join('\n')
    .trim();
