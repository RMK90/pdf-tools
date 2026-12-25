import type { Frame } from '@playwright/test';
import type { ByteSource, Engine } from '@pdf-tools/pdf-core/node';
import { generatePdf, writeFile, type PdfOptions } from '../../fixtures/pdf.ts';

/** What "pnpm bench:tools" measures, by the id of the tool. */
export interface ToolCase {
  /** Writes the files that people would choose, and returns their paths. */
  readonly files: (folder: string, size: SizeName) => string[];
  /** What people do between choosing the files and starting. */
  readonly prepare?: (frame: Frame) => Promise<void>;
  /** The work of the tool in the engine alone, for its memory with 200 MB. */
  readonly engine?: (engine: Engine, files: readonly ByteSource[]) => void;
}

const MB = 1_000_000;
export const sizes = {
  '10 MB': { kind: 'mixed', pages: 50, bytes: 10 * MB },
  '100 MB': { kind: 'mixed', pages: 200, bytes: 100 * MB },
  '200 MB': { kind: 'mixed', pages: 400, bytes: 200 * MB },
  '2,000 pages': { kind: 'text', pages: 2000 },
} as const satisfies Record<string, PdfOptions>;
export type SizeName = keyof typeof sizes;

const pathOf = (folder: string, size: SizeName, label: string) =>
  `${folder}/${size.replace(/\W+/g, '-')}-${label}.pdf`;

/** The trailer is lost, so that the engine has to look for every object. */
function damaged(folder: string, size: SizeName): string[] {
  const path = pathOf(folder, size, 'damaged');
  const chunks = [...generatePdf(sizes[size])];
  writeFile(path, chunks.slice(0, -1));
  return [path];
}

export const toolCases: Readonly<Record<string, ToolCase>> = {
  repair: {
    files: damaged,
    engine: (engine, [file]) => {
      if (file === undefined) throw new Error('No file');
      const { outcome } = engine.repair(engine.openDamaged(file));
      if (outcome !== 'whole') throw new Error(`Not repaired: ${outcome}`);
    },
  },
};
