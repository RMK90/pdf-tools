import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { RecogniserLanguage } from '../../apps/tool-frame/src/recognise/languages.ts';
import { nodeTesseract } from '../../apps/tool-frame/src/recognise/node.ts';
import { readPage } from '../../apps/tool-frame/src/recognise/read-page.ts';
import { betterLanguage, languageOfPart } from '../../apps/tool-frame/src/scan/other-language.ts';
import type { RecognisedPage } from '../../packages/reading/src/index.ts';
import { drawnPage, filesOf, keptAs, openPdf, pageOf, sizeOf } from '../spikes/word/scan-pages.ts';

/**
 * How often the hint to another language is right, and how often it is wrong (docs/tools/scan-to-excel.md, "The
 * language"): documents in seven languages, scans of paper and pages drawn from files, each read with its own
 * language, with English, with Arabic and with one more.
 *
 *   PDF_TOOLS_FILES=<main> node scripts/public-files/scan-languages.ts <folder> [--list]
 *
 * The first run reads two pages of each file four times, which takes minutes. "--list" names every wrong hint.
 */
const PROCESSES = 4;
const PAGES = 2;
const all: readonly RecogniserLanguage[] = ['en', 'es', 'de', 'it', 'fr', 'pt', 'ar'];
const [folder = '', ...flags] = process.argv.slice(2);
if (folder === '' || folder.startsWith('--')) throw new Error('Name a folder');

interface Case {
  readonly name: string;
  readonly file: string;
  readonly at: readonly number[];
  readonly truth: RecogniserLanguage;
  readonly read: RecogniserLanguage;
}
const cases = (): Case[] =>
  (['real', 'public-aside'] as const).flatMap((set) =>
    filesOf(set).flatMap(({ name, file, language, pages }): Case[] => {
      if (language === undefined) return [];
      const document = openPdf(file);
      const at = pages(document.countPages()).slice(0, PAGES);
      document.destroy();
      const next = all[(all.indexOf(language) + 1) % 6] ?? 'en';
      return [...new Set<RecogniserLanguage>([language, 'en', 'ar', next])].map((read) => ({
        ...{ name, file, at, read },
        truth: language,
      }));
    }),
  );
const fileOf = ({ name, read }: Case) => keptAs(folder, 'real', name, `as-${read}`);

async function readPart(part: number): Promise<void> {
  const engines = new Map<string, Awaited<ReturnType<typeof nodeTesseract>>>();
  for (const [nth, own] of cases().entries()) {
    if (nth % PROCESSES !== part || existsSync(fileOf(own))) continue;
    const engine = engines.get(own.read) ?? (await nodeTesseract([own.read]));
    engines.set(own.read, engine);
    const document = openPdf(own.file);
    const read = own.at.map((number, page) => {
      const loaded = pageOf(document, number);
      const drawn = drawnPage(loaded, 'clean');
      return readPage(engine, { page, size: sizeOf(loaded), drawn }, own.read);
    });
    document.destroy();
    writeFileSync(fileOf(own), JSON.stringify(read));
  }
}

function count(): void {
  const isWell = (own: Case, said: string | undefined) => {
    const isOther = (own.truth === 'ar') !== (own.read === 'ar');
    return said === own.truth || (isOther && said === 'other');
  };
  const sums = new Map<
    string,
    { asked: number; right: number; silent: number; wrong: number; part: number; wrongPart: number }
  >();
  for (const own of cases()) {
    const pages = JSON.parse(readFileSync(fileOf(own), 'utf8')) as RecognisedPage[];
    const inOwn = own.read === own.truth;
    for (const [unit, some] of [
      ['file', [pages]] as const,
      ['page', pages.map((one) => [one])] as const,
    ])
      for (const [at, given] of some.entries()) {
        // An empty page has no language.
        const words = given.flatMap(({ lines }) => lines.flatMap((line) => line.words)).length;
        if (words === 0 && given.every(({ nothing }) => nothing === undefined)) continue;
        const said = betterLanguage(given, [own.read]);
        const key = `by ${unit}: ${inOwn ? 'read in its own language' : `read as ${own.read === 'en' ? 'English' : own.read === 'ar' ? 'Arabic' : 'another'}`}`;
        const sum = sums.get(key) ?? {
          ...{ asked: 0, right: 0, silent: 0, wrong: 0 },
          ...{ part: 0, wrongPart: 0 },
        };
        sums.set(key, sum);
        sum.asked++;
        // Only asked where the whole speaks for no language, so it counts among the silent ones as well.
        const part = said === undefined ? languageOfPart(given, [own.read]) : undefined;
        if (part !== undefined) {
          const isRight = part === own.truth;
          if (isRight) sum.part++;
          else sum.wrongPart++;
          if (flags.includes('--list') && !isRight)
            console.log(
              `${own.name} ${unit} ${String(at)}: ${own.truth} read as ${own.read}, says ${part} of a part`,
            );
        }
        if (said === undefined) sum.silent++;
        else if (!inOwn && isWell(own, said)) sum.right++;
        else sum.wrong++;
        const isNamed = said === undefined ? !inOwn : inOwn || !isWell(own, said);
        if (flags.includes('--list') && isNamed)
          console.log(
            `${own.name} ${unit} ${String(at)}: ${own.truth} read as ${own.read}, says ${said ?? 'nothing'}, ${String(words)} words`,
          );
      }
  }
  console.table(Object.fromEntries([...sums].sort(([a], [b]) => a.localeCompare(b))));
}

if (process.send !== undefined) await readPart(Number(flags[0]));
else {
  mkdirSync(path.join(folder, 'real'), { recursive: true });
  if (cases().some((own) => !existsSync(fileOf(own))))
    await Promise.all(
      Array.from(
        { length: PROCESSES },
        (_, part) =>
          new Promise<void>((resolve, reject) => {
            fork(import.meta.filename, [folder, String(part)]).on('exit', (code) => {
              if (code === 0) resolve();
              else reject(new Error(`Part ${String(part)} failed`));
            });
          }),
      ),
    );
  count();
}
