/** What stands in a PDF, read without the engine. A name is a string, a text its bytes. */
export type Value = null | boolean | number | string | Uint8Array | Ref | readonly Value[] | Dict;
export type Dict = ReadonlyMap<string, Value>;
export class Ref {
  readonly number: number;
  constructor(number: number) {
    this.number = number;
  }
}

export const isDict = (value: Value | undefined): value is Dict => value instanceof Map;
const isSpace = (byte: number | undefined) =>
  byte === 32 || byte === 10 || byte === 13 || byte === 9 || byte === 12 || byte === 0;
const isEnd = (byte: number | undefined) =>
  byte === undefined || isSpace(byte) || '()<>[]{}/%'.includes(String.fromCharCode(byte));
/** Anything nested deeper was made to break a reader. */
const DEEPEST = 200;

/** Goes through bytes from the front to the back, one value at a time. */
export class Cursor {
  readonly bytes: Uint8Array;
  at: number;

  constructor(bytes: Uint8Array, at = 0) {
    this.bytes = bytes;
    this.at = at;
  }

  skipSpace(): void {
    for (; this.at < this.bytes.length; this.at++) {
      if (this.bytes[this.at] === 37)
        while (this.at < this.bytes.length && !this.#isLineEnd()) this.at++;
      else if (!isSpace(this.bytes[this.at])) return;
    }
  }

  /** Whether these letters stand here. Goes behind them if so. */
  takes(word: string): boolean {
    for (let index = 0; index < word.length; index++)
      if (this.bytes[this.at + index] !== word.charCodeAt(index)) return false;
    this.at += word.length;
    return true;
  }

  /** The letters up to the next space or bracket. */
  word(): string {
    let text = '';
    while (!isEnd(this.bytes[this.at])) text += String.fromCharCode(this.bytes[this.at++] ?? 0);
    return text;
  }

  value(depth = 0): Value {
    if (depth > DEEPEST) throw new Error('Too deep');
    this.skipSpace();
    if (this.takes('<<')) return this.#dict(depth);
    if (this.takes('[')) return this.#list(depth);
    if (this.takes('(')) return this.#text();
    if (this.takes('<')) return this.#hex();
    if (this.takes('/')) return this.#name();
    const start = this.at;
    const word = this.word();
    if (word === 'true' || word === 'false') return word === 'true';
    if (word === 'null') return null;
    const number = Number(word);
    if (word === '' || Number.isNaN(number)) throw new Error(`No value at ${String(start)}`);
    return this.#refFrom(number) ?? number;
  }

  #refFrom(number: number): Ref | undefined {
    const before = this.at;
    this.skipSpace();
    if (/^\d+$/.test(this.word())) {
      this.skipSpace();
      if (this.bytes[this.at] === 82 && isEnd(this.bytes[this.at + 1])) {
        this.at++;
        return new Ref(number);
      }
    }
    this.at = before;
    return undefined;
  }

  #dict(depth: number): Dict {
    const entries = new Map<string, Value>();
    for (;;) {
      this.skipSpace();
      if (this.takes('>>')) return entries;
      if (!this.takes('/')) throw new Error(`No name at ${String(this.at)}`);
      const name = this.#name();
      entries.set(name, this.value(depth + 1));
    }
  }

  #list(depth: number): Value[] {
    const items: Value[] = [];
    for (;;) {
      this.skipSpace();
      if (this.takes(']')) return items;
      items.push(this.value(depth + 1));
    }
  }

  #name(): string {
    return this.word().replace(/#([0-9a-f]{2})/gi, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    );
  }

  #hex(): Uint8Array {
    let digits = '';
    for (; this.at < this.bytes.length && this.bytes[this.at] !== 62; this.at++)
      if (!isSpace(this.bytes[this.at])) digits += String.fromCharCode(this.bytes[this.at] ?? 0);
    this.at++;
    const pairs = digits.match(/..?/g) ?? [];
    return Uint8Array.from(pairs, (pair) => Number.parseInt(pair.padEnd(2, '0'), 16));
  }

  #text(): Uint8Array {
    const found: number[] = [];
    for (let open = 1; this.at < this.bytes.length;) {
      const byte = this.bytes[this.at++] ?? 0;
      if (byte === 92) this.#escaped(found);
      else {
        if (byte === 40) open++;
        if (byte === 41 && --open === 0) break;
        found.push(byte);
      }
    }
    return Uint8Array.from(found);
  }

  #escaped(found: number[]): void {
    const sign = String.fromCharCode(this.bytes[this.at++] ?? 0);
    const place = 'nrtbf'.indexOf(sign);
    if (place >= 0) found.push([10, 13, 9, 8, 12][place] ?? 0);
    else if (sign === '\r') this.takes('\n');
    else if (/[0-7]/.test(sign)) {
      let digits = sign;
      while (digits.length < 3 && /[0-7]/.test(String.fromCharCode(this.bytes[this.at] ?? 0)))
        digits += String.fromCharCode(this.bytes[this.at++] ?? 0);
      found.push(Number.parseInt(digits, 8) & 255);
    } else if (sign !== '\n') found.push(sign.charCodeAt(0));
  }

  #isLineEnd(): boolean {
    return this.bytes[this.at] === 10 || this.bytes[this.at] === 13;
  }
}
