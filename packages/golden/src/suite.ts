import type { DocumentId, MergeOptions, RenderedPage } from '@pdf-tools/pdf-core';
import { snapshotPdf, type PdfSnapshot } from './snapshot.ts';

/** What the suite needs from an engine. Fits the one in a worker and one that is called directly. */
export interface SuiteEngine {
  readonly open: (file: Blob, password?: string) => Promise<DocumentId>;
  readonly merge: (
    ids: readonly DocumentId[],
    options?: MergeOptions,
  ) => DocumentId | Promise<DocumentId>;
  readonly save: (id: DocumentId) => Blob | Promise<Blob>;
  readonly renderPage: (
    id: DocumentId,
    index: number,
    scale: number,
  ) => RenderedPage | Promise<RenderedPage>;
  readonly closeAll: () => unknown;
}

export interface SuiteInput {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly password?: string | undefined;
}

export type Operation =
  | { readonly type: 'save' }
  | { readonly type: 'merge'; readonly options?: MergeOptions };

export interface CaseResult {
  readonly snapshot: PdfSnapshot;
  /** The first page of the result at 72 dots per inch. */
  readonly picture: RenderedPage;
}

/** Runs one operation the way a tool does, then looks at the file that came out. */
export async function runOperation(
  engine: SuiteEngine,
  operation: Operation,
  inputs: readonly SuiteInput[],
): Promise<CaseResult> {
  const ids: DocumentId[] = [];
  for (const { bytes, password } of inputs)
    ids.push(await engine.open(new Blob([bytes]), password));
  const [first] = ids;
  if (first === undefined) throw new Error('A case needs at least one file');

  const result = operation.type === 'merge' ? await engine.merge(ids, operation.options) : first;
  const saved = await engine.save(result);
  const reopened = await engine.open(saved, inputs[0]?.password);
  const picture = await engine.renderPage(reopened, 0, 1);
  await engine.closeAll();

  const bytes = new Uint8Array(await saved.arrayBuffer());
  return { snapshot: snapshotPdf(bytes, inputs[0]?.password), picture };
}
