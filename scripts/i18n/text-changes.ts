import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { textChanges, type Texts } from './compare-texts.ts';

/**
 * Every text for visitors that differs between a commit and the working tree, as Markdown:
 * node scripts/i18n/text-changes.ts <commit> [<file>]. The privacy page and the terms are in it too.
 */
const [ref, file] = process.argv.slice(2);
if (ref === undefined) throw new Error('Name a commit: text-changes.ts <commit> [<file>]');

const PACKAGE = 'packages/i18n';
type I18n = typeof import('@pdf-tools/i18n');
const load = async (root: string) =>
  (await import(pathToFileURL(join(root, PACKAGE, 'src/index.ts')).href)) as I18n;

/** The package has no dependencies, so its files at a commit run anywhere. */
async function loadAt(commit: string): Promise<I18n> {
  const folder = mkdtempSync(join(tmpdir(), 'texts-'));
  try {
    const paths = execFileSync('git', ['ls-tree', '-r', '--name-only', commit, '--', PACKAGE], {
      encoding: 'utf8',
    });
    for (const path of paths.split('\n').filter((one) => /\.(ts|json)$/.test(one))) {
      const target = join(folder, path);
      mkdirSync(join(target, '..'), { recursive: true });
      writeFileSync(target, execFileSync('git', ['show', `${commit}:${path}`]));
    }
    return await load(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** By tool, then what several tools share, then the pages without a tool. */
function textsOf({ toolContent, catalogues, idPhotoWords, guideContent, ...rest }: I18n): Texts {
  const locales = Object.keys(catalogues);
  const by = (one: (locale: string) => unknown): Readonly<Record<string, unknown>> =>
    Object.fromEntries(locales.map((locale) => [locale, one(locale)]));
  /** A record by language, whatever its own type says of the languages it has. */
  const of = (record: object | undefined, locale: string): unknown =>
    (record as Readonly<Record<string, unknown>> | undefined)?.[locale];
  return {
    ...Object.fromEntries(
      Object.entries(toolContent).flatMap(([id, tool]) => [
        [
          id,
          by((locale) => ({
            name: of(tool.name, locale),
            summary: of(tool.summary, locale),
            page: of(tool.page, locale),
            labels: of(tool.labels, locale),
            keywords: of(tool.keywords, locale),
          })),
        ] as const,
        ...Object.entries(tool.variants).map(
          ([variant, page]) => [`${id}/${variant}`, by((locale) => of(page, locale))] as const,
        ),
      ]),
    ),
    'Messages of the interface': by((locale) => of(catalogues, locale)),
    // A commit before S47 has none.
    'Home page': by((locale) => of((rest as Partial<typeof rest>).homeWords, locale)),
    'ID photos': by((locale) => of(idPhotoWords, locale)),
    ...Object.fromEntries(
      Object.entries(guideContent).map(([id, guide]) => [
        `Guide: ${id}`,
        by((locale) => of(guide, locale)),
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(rest.legalContent).map(([id, legal]) => [
        `Page: ${id}`,
        by((locale) => of(legal, locale)),
      ]),
    ),
  };
}

const now = await load(resolve('.'));
const others = Object.fromEntries(
  Object.entries(now.locales)
    .filter(([id]) => id !== 'en' && id !== 'ar')
    .map(([id, { name }]) => [id, name]),
);
const document = textChanges(textsOf(await loadAt(ref)), textsOf(now), others);
if (file === undefined) process.stdout.write(document);
else writeFileSync(file, document);
