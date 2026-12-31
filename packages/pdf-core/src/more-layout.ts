import { keepsLayout } from './blocks/layout.ts';
import { toWord } from './docx/from-pdf.ts';
import { writeLayoutFile } from './docx/layout/write.ts';

type ToWord = typeof toWord;
type Given = Parameters<ToWord>;

/** For Word files that keep the layout. With "moreText" in one worker file, in builds that offer it. */
export const moreLayout = {
  keepsLayout,
  toWordWithLayout: (
    mu: Given[0],
    open: Given[1],
    recognised?: Given[2],
    onProgress?: Given[3],
    tables?: Given[5],
  ): ReturnType<ToWord> =>
    toWord(
      mu,
      open,
      recognised,
      onProgress,
      { reads: keepsLayout, write: writeLayoutFile },
      tables,
    ),
};
export type LayoutEngine = typeof moreLayout;
