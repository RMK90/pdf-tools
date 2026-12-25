import type { DocumentId, Engine } from '../../../packages/pdf-core/src/engine.ts';

export interface Bates {
  readonly prefix: string;
  readonly suffix: string;
  /** Digits, filled up with zeros. */
  readonly length: number;
  readonly start: number;
}

export const batesNumber = ({ prefix, suffix, length, start }: Bates, at: number): string =>
  `${prefix}${String(start + at).padStart(length, '0')}${suffix}`;

/** Stamps files one after another, and goes on counting from one to the next. */
export function stampAll(
  engine: Pick<Engine, 'pageSizes' | 'stamp'>,
  files: readonly DocumentId[],
  options: Bates,
): { ids: DocumentId[]; first: string[]; last: string[] } {
  let done = 0;
  const [ids, first, last]: [DocumentId[], string[], string[]] = [[], [], []];
  for (const file of files) {
    const sizes = engine.pageSizes(file);
    const texts = sizes.map((_, at) => batesNumber(options, done + at));
    const contents = texts.map(
      (text) =>
        ({
          type: 'text',
          text,
          size: 10,
          color: [0, 0, 0],
          direction: 'ltr',
          align: 'start',
          bold: false,
        }) as const,
    );
    const places = sizes.map(([width, height], page) => ({
      content: page,
      page,
      at: [width - 36, height - 28] as [number, number],
      anchor: [1, 1] as [number, number],
    }));
    ids.push(engine.stamp(file, contents, places));
    first.push(texts[0] ?? '');
    last.push(texts.at(-1) ?? '');
    done += sizes.length;
  }
  return { ids, first, last };
}
