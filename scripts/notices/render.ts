interface Entry {
  readonly name: string;
  readonly licence: string;
  readonly texts: readonly string[];
}

export interface NoticesInput {
  readonly creditLines: readonly string[];
  readonly components: readonly Entry[];
  readonly packages: readonly (Entry & { readonly version: string })[];
}

const RULE = '='.repeat(80);

export function renderNotices({ creditLines, components, packages }: NoticesInput): string {
  const named = packages.map(({ name, version, licence, texts }) => ({
    title: `${name} ${version} (${licence})`,
    text: texts.map(tidy).join('\n\n') || 'The package contains no licence file.',
  }));
  named.sort((a, b) => (a.title < b.title ? -1 : 1));

  return [
    'THIRD-PARTY NOTICES',
    'This software contains, or was built with, the work of others. Their notices follow.',
    ...creditLines,
    heading('PART 1: Libraries, fonts and data compiled into the PDF engine (MuPDF)'),
    ...components.map(({ name, licence, texts }) =>
      block([`${name} (${licence})`], texts.map(tidy).join('\n\n')),
    ),
    heading('PART 2: Packages'),
    ...[...Map.groupBy(named, ({ text }) => text)].map(([text, group]) =>
      block(
        group.map(({ title }) => title),
        text,
      ),
    ),
  ]
    .join('\n\n')
    .concat('\n');
}

const heading = (title: string) => `${RULE}\n${title}\n${RULE}`;
const block = (titles: readonly string[], text: string) =>
  `${'-'.repeat(80)}\n${titles.join('\n')}\n\n${text}`;
const tidy = (text: string) => text.replaceAll('\r\n', '\n').trim();
