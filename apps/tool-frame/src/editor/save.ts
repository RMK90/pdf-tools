import type { OnProgress, RemoteEngine } from '@pdf-tools/pdf-core';
import { isRearranged, keptPages } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import { makeFrom, onePdf, placed } from '../operations.ts';
import type { NamedBlob, Task } from '../workspace.ts';

const SUFFIX = '-edited.pdf';

/**
 * First what lies on the pages, in a copy where every page is still in its place, and then their order. So
 * a text stays with its page. New pages are only made when one was moved: that leaves out what belongs to
 * the whole file, such as attachments (docs/tools/pages.md), and writing on a page does not.
 */
export async function saveEdited(
  engine: RemoteEngine,
  task: Task,
  onProgress: OnProgress,
): Promise<NamedBlob> {
  const { id, name, pages } = onePdf(task);
  if (!isRearranged(pages)) return placed(engine, task, SUFFIX, onProgress);
  const { contents, places } = task.input.stamps ?? { contents: [], places: [] };
  const hasText = places.length > 0;
  const share = hasText ? 0.5 : 1;
  const source = hasText
    ? await engine.stamp(id, contents, places, (done) => {
        onProgress(done * (1 - share));
      })
    : id;
  try {
    const blob = await makeFrom(engine, source, keptPages(pages, 'act'), {
      like: id,
      onProgress: (done) => {
        onProgress(1 - share + done * share);
      },
    });
    return { name: resultName(name, SUFFIX), blob };
  } finally {
    if (source !== id) await engine.close(source);
  }
}
