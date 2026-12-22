import type { DocumentId, MergeOptions, PagePick, RenderedPage } from '@pdf-tools/pdf-core';
import { snapshotPdf, type PdfSnapshot } from './snapshot.ts';

/** What the suite needs from an engine. Fits the one in a worker and one that is called directly. */
export interface SuiteEngine {
  readonly open: (file: Blob, password?: string) => Promise<DocumentId>;
  readonly merge: (
    ids: readonly DocumentId[],
    options?: MergeOptions,
  ) => DocumentId | Promise<DocumentId>;
  readonly assemble: (
    pages: readonly PagePick[],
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

/** A page for "assemble": page "page" of input "input", both counted from 0. */
export interface PlannedPage {
  readonly input: number;
  readonly page: number;
  readonly rotation?: number;
}

export type Operation =
  | { readonly type: 'save' }
  | { readonly type: 'merge'; readonly options?: MergeOptions }
  | { readonly type: 'assemble'; readonly pages: readonly PlannedPage[] };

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

  const result = await resultOf(engine, operation, ids, first);
  const saved = await engine.save(result);
  const reopened = await engine.open(saved, inputs[0]?.password);
  const picture = await engine.renderPage(reopened, 0, 1);
  await engine.closeAll();

  const bytes = new Uint8Array(await saved.arrayBuffer());
  // A new document has no encryption, so only a saved input needs the password again.
  const password = operation.type === 'save' ? inputs[0]?.password : undefined;
  return { snapshot: snapshotPdf(bytes, password), picture };
}

function resultOf(
  engine: SuiteEngine,
  operation: Operation,
  ids: readonly DocumentId[],
  first: DocumentId,
): DocumentId | Promise<DocumentId> {
  switch (operation.type) {
    case 'save':
      return first;
    case 'merge':
      return engine.merge(ids, operation.options);
    case 'assemble':
      return engine.assemble(
        operation.pages.map(({ input, page, rotation }) => ({
          document: ids[input] ?? first,
          page,
          ...(rotation === undefined ? {} : { rotation }),
        })),
      );
  }
}
