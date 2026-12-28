import type { ChooseMessage } from '@pdf-tools/frame-protocol';
import type { Locale } from '@pdf-tools/i18n/words';
import type { IdPhotoStart } from '@pdf-tools/tools';
import { idPhotoMode, sheetLayout, type IdPhotoMode } from '@pdf-tools/ui/id-photo.tsx';
import { loadPhotoWords } from 'virtual:id-photo';
import { connect, keepEncoder } from './pictures/connect.ts';
import { resultName } from './names.ts';

/**
 * Cropping for a document or a form. Loaded only by the pages for that, with the sizes and the words of
 * one language. A build of the public site has it only once one of its pages does.
 */
export async function loadIdPhoto(
  locale: Locale,
  start: IdPhotoStart,
  results: () => readonly File[],
  onAsked: (listener: (message: ChooseMessage) => void) => () => void,
): Promise<IdPhotoMode> {
  const load = loadPhotoWords[locale];
  if (load === undefined) throw new Error(`No sizes for "${locale}"`);
  const { choices, words } = await load();
  return idPhotoMode({
    choices,
    words,
    start,
    onAsked,
    async makeSheet(size, paper, type) {
      const [photo] = results();
      if (photo === undefined) throw new Error('There is no photo to print');
      const ended = new AbortController();
      try {
        const ask = await connect(ended.signal);
        const layout = sheetLayout(size, paper);
        const answer = await ask({
          sheet: { photo, size, layout, type, encoder: await keepEncoder() },
        });
        if (!('sheet' in answer)) throw new Error('No sheet came back');
        return { name: resultName(photo.name, `-sheet.${type}`), blob: answer.sheet };
      } finally {
        ended.abort();
      }
    },
  });
}
