import { binaries, type Binary } from './components.ts';

interface Entry {
  readonly name: string;
  readonly licence: string;
  readonly texts: readonly string[];
}

export interface NoticesInput {
  readonly creditLines: readonly string[];
  readonly components: readonly (Entry & { readonly binary: Binary })[];
  readonly packages: readonly (Entry & { readonly version: string })[];
}

const RULE = '='.repeat(80);
const ENGINES: Record<Binary, string> = {
  MuPDF: 'the PDF engine (MuPDF)',
  Tesseract: 'the engine for text recognition (Tesseract)',
};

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
    ...binaries.flatMap((binary, at) => [
      heading(`PART ${String(at + 1)}: Libraries, fonts and data compiled into ${ENGINES[binary]}`),
      ...components
        .filter((one) => one.binary === binary)
        .map(({ name, licence, texts }) =>
          block([`${name} (${licence})`], texts.map(tidy).join('\n\n')),
        ),
    ]),
    heading(`PART ${String(binaries.length + 1)}: Packages`),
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
