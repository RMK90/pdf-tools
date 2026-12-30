/** Which texts changed between two states, as a document that people read. */

/** By tool or part, then by language. */
export type Texts = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

/** What says where a link leads or how a text is shown, and is no text. */
const NOT_TEXT = new Set(['tool', 'variant', 'option', 'only', 'isLocal']);

/** Every text below a value, with the way to it: "faq 2 question". */
export function* linesOf(value: unknown, path = ''): Generator<[key: string, text: string]> {
  if (typeof value === 'string') {
    if (value !== '') yield [path, value];
  } else if (typeof value === 'function') {
    yield [path, '(worked out by the page)'];
  } else if (Array.isArray(value)) {
    if (path.endsWith('keywords')) yield [path, value.join(', ')];
    else for (const [at, one] of value.entries()) yield* linesOf(one, `${path} ${String(at + 1)}`);
  } else if (typeof value === 'object' && value !== null) {
    for (const [name, one] of Object.entries(value)) {
      if (!NOT_TEXT.has(name)) yield* linesOf(one, `${path} ${name}`.trim());
    }
  }
}

const cell = (text: string) =>
  text.replaceAll('<', '&lt;').replaceAll('|', '\\|').replaceAll(/\r?\n/g, '<br>');
const row = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;

/** Before and after. A text that is in neither state leaves both cells empty. */
function pair(before: string | undefined, after: string | undefined): [string, string] {
  if (before === undefined && after === undefined) return ['', ''];
  if (before === after) return [cell(before ?? ''), '(unchanged)'];
  return [
    before === undefined ? '(none)' : cell(before),
    after === undefined ? '(removed)' : cell(after),
  ];
}

/** One table for each part in which a text of these languages changed. */
function tables(before: Texts, after: Texts, languages: readonly (readonly [string, string])[]) {
  const parts = [...new Set([...Object.keys(after), ...Object.keys(before)])];
  return parts.flatMap((part) => {
    const states = languages.map(
      ([locale]) =>
        [
          new Map(linesOf(before[part]?.[locale])),
          new Map(linesOf(after[part]?.[locale])),
        ] as const,
    );
    const keys = [...new Set(states.flatMap(([old, now]) => [...now.keys(), ...old.keys()]))];
    const changed = keys.filter((key) =>
      states.some(([old, now]) => old.get(key) !== now.get(key)),
    );
    if (changed.length === 0) return [];
    const head = ['Text', ...languages.flatMap(([, name]) => [`${name} before`, `${name} after`])];
    return [
      {
        part,
        count: changed.length,
        lines: [
          row(head),
          row(head.map(() => '---')),
          ...changed.map((key) =>
            row([cell(key), ...states.flatMap(([old, now]) => pair(old.get(key), now.get(key)))]),
          ),
        ],
      },
    ];
  });
}

/** English beside Arabic first, then each other language by itself. */
export function textChanges(
  before: Texts,
  after: Texts,
  others: Readonly<Record<string, string>>,
): string {
  const sections = [
    {
      title: 'English and Arabic',
      languages: [
        ['en', 'English'],
        ['ar', 'Arabic'],
      ] as const,
    },
    ...Object.entries(others).map(([locale, name]) => ({
      title: name,
      languages: [[locale, name]] as const,
    })),
  ].map(({ title, languages }) => {
    const found = tables(before, after, languages);
    const count = found.reduce((sum, one) => sum + one.count, 0);
    return [
      `## ${title}`,
      count === 0 ? 'No text changed.' : `Changed lines: ${String(count)}.`,
      ...found.flatMap(({ part, lines }) => [`### ${part}`, lines.join('\n')]),
    ].join('\n\n');
  });
  return ['# Changed texts', ...sections].join('\n\n') + '\n';
}
