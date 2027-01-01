import { readFile } from 'node:fs/promises';
import {
  bytesSource,
  createMupdfEngine,
  fontFiles,
  lineFontFiles,
  type ByteSource,
  readText,
  type FontSet,
  type LineFontSet,
  type RemoteContent,
  type StampContent,
} from '@pdf-tools/pdf-core/node';
import type { SuiteEngine } from './suite.ts';

/** The engine in this process, with files given as blobs, as they are in browsers. */
export function nodeEngine(): SuiteEngine {
  const engine = createMupdfEngine();
  return {
    ...engine,
    readText: (id) => readText(engine, id),
    addPicture: async (id, picture, layout) => {
      engine.addPicture(id, picture instanceof Blob ? await source(picture) : picture, layout);
    },
    useFonts: async (files) => {
      const sources = await Promise.all(
        Object.entries(files).map(async ([name, file]) => [name, await source(file)] as const),
      );
      engine.useFonts(Object.fromEntries(sources) as unknown as FontSet<ByteSource>);
    },
    useLineFonts: async (files) => {
      const sources = await Promise.all(
        Object.entries<Blob>(files).map(
          async ([name, file]) => [name, await source(file)] as const,
        ),
      );
      engine.useLineFonts(Object.fromEntries(sources) as unknown as LineFontSet<ByteSource>);
    },
    stamp: async (id, contents, places) =>
      engine.stamp(id, await Promise.all(contents.map(localContent)), places),
    annotate: async (id, contents, annotations) =>
      engine.annotate(id, await Promise.all(contents.map(localContent)), annotations),
    lookAtLines: async (id, finished, pages, drawn) =>
      engine.lookAtLines(id, await source(finished), pages, drawn),
    openLike: async (file, like) => engine.openLike(await source(file), like),
    openDamaged: async (file, password) => engine.openDamaged(await source(file), password),
    open: async (file, password) => engine.open(await source(file), password),
  };
}

async function localContent(content: RemoteContent): Promise<StampContent> {
  if (content.type !== 'picture') return content;
  const { picture } = content;
  return { ...content, picture: picture instanceof Blob ? await source(picture) : picture };
}

const source = async (blob: Blob) => bytesSource(new Uint8Array(await blob.arrayBuffer()));

/** The fonts for changed lines, as the tool frame serves them. */
export async function nodeLineFonts(): Promise<LineFontSet<Blob>> {
  const files = Object.entries(lineFontFiles).map(
    async ([name, file]) => [name, new Blob([await readFile(file)])] as const,
  );
  return Object.fromEntries(await Promise.all(files)) as unknown as LineFontSet<Blob>;
}

/** The fonts for stamps, as the tool frame serves them. */
export async function nodeFonts(): Promise<FontSet<Blob>> {
  const read = async (file: string) => new Blob([await readFile(file)]);
  return {
    arabic: await read(fontFiles.arabic),
    latin: await read(fontFiles.latin),
    arabicBold: await read(fontFiles.arabicBold),
    latinBold: await read(fontFiles.latinBold),
  };
}
