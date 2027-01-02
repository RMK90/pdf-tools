import { loadHomeWords } from 'virtual:home';
import type { Locale } from '@pdf-tools/i18n/words';
import type { EngineSession } from '@pdf-tools/pdf-core';
import { lineFonts, startLinesEngine } from '@pdf-tools/pdf-core/browser-lines';
import type { FrameTool } from '@pdf-tools/tools';
import { openChoices, openVariants, OPENS_PDF, type OpenKind } from '@pdf-tools/tools/open-file';
import { takesType, typeOf } from '@pdf-tools/ui';
import {
  mountOpenFile,
  unmountOpenFile,
  type OpenFound,
  type SaidOfFiles,
} from '@pdf-tools/ui/open-file.tsx';
import '@pdf-tools/ui/open-file.css';
import { kindOf, withType } from './kind.ts';
import { pdfKind } from './look.ts';

interface OpenFileSetup {
  readonly locale: Locale;
  readonly tools: readonly FrameTool[];
  readonly maxBytes: number;
  /** Loads the code of a tool, so that nothing has to be loaded once there is a file. */
  readonly prepare: () => Promise<unknown>;
  /** Goes on in a tool with the files. */
  readonly open: (
    tool: string,
    files: readonly File[],
    page: { readonly variant?: string | undefined; readonly said: string },
  ) => void;
  readonly release: () => void;
}

const sentences: Readonly<Partial<Record<OpenKind, SaidOfFiles>>> = {
  scan: 'scan',
  image: 'image',
  archive: 'archive',
  damaged: 'damaged',
};

/**
 * The card "Open a file" of the home page (docs/tools/open-file.md). A PDF goes on into the editor by itself, and
 * for everything else there is a choice. The page around the frame hears which tool it is, and nothing else.
 */
export async function startOpenFile(root: Element, setup: OpenFileSetup): Promise<void> {
  const { locale, tools, maxBytes, prepare, release } = setup;
  const load = loadHomeWords[locale];
  if (load === undefined) throw new Error(`No home page in "${locale}"`);
  const { card, open: words, tools: shown } = await load();

  let session: EngineSession | undefined;
  /** Kept between two files, and ended before another tool starts its own: phones have room for one. */
  const engine = () => (session ??= startLinesEngine());
  const end = () => {
    session?.end();
    session = undefined;
  };
  let isReady: Promise<unknown> | undefined;
  const getReady = () => {
    isReady ??= Promise.all([prepare(), engine().engine.memoryBytes(), lineFonts(() => true)]).then(
      () => {
        // From here on nothing is asked for. Tests wait for it.
        root.setAttribute('data-warm', '');
      },
      () => {
        // The next file tries again, and says so if that fails too.
        isReady = undefined;
        end();
      },
    );
  };

  const open = (id: string, files: readonly File[]) => {
    end();
    root.removeAttribute('data-warm');
    unmountOpenFile(root);
    const own = openVariants[id];
    setup.open(own?.tool ?? id, files, { variant: own?.variant, said: id });
  };

  const offer = (
    kind: OpenKind,
    files: readonly File[],
    more: readonly SaidOfFiles[] = [],
  ): OpenFound => {
    const takesAll = (id: string) => {
      const tool = tools.find((one) => one.id === (openVariants[id]?.tool ?? id));
      return (
        shown.some((one) => one.id === id) &&
        tool !== undefined &&
        (tool.multiFile || files.length === 1) &&
        files.every((file) => takesType(tool.accepts, typeOf(file)))
      );
    };
    const offered = openChoices[kind].filter(takesAll);
    // Such as a ZIP in a language without the tool that opens one.
    if (offered.length === 0 && kind !== 'other')
      return offer('other', files, [files.length === 1 ? 'unknown' : 'mixed']);
    const own = sentences[kind];
    const again = offered.filter(
      (id) =>
        openVariants[id]?.variant === 'scan' ||
        tools.find((one) => one.id === id)?.run.recognises === true,
    );
    return { type: 'choices', tools: offered, again, says: [...(own ? [own] : []), ...more] };
  };

  const look = async (chosen: readonly File[]): Promise<OpenFound> => {
    const problem = (name: Extract<OpenFound, { type: 'problem' }>['problem']): OpenFound => ({
      type: 'problem',
      problem: name,
    });
    if (chosen.every(({ size }) => size === 0)) return problem('empty');
    if (chosen.reduce((sum, { size }) => sum + size, 0) > maxBytes) return problem('tooLarge');
    let files: readonly File[];
    try {
      files = await Promise.all(chosen.map(withType));
    } catch {
      // It cannot be read: a folder that was chosen as a file, or one that is gone again.
      return problem('folder');
    }
    const seen = kindOf(files);
    if (seen.type === 'known') {
      if (seen.kind !== 'other') return offer(seen.kind, files);
      return offer('other', files, [files.length === 1 ? 'unknown' : 'mixed']);
    }
    getReady();
    const [file] = files;
    const kind = file === undefined ? 'damaged' : await pdfKind(engine(), file);
    if (kind === 'not-loaded') {
      end();
      isReady = undefined;
      return problem('notLoaded');
    }
    if (kind === 'damaged') return offer('damaged', files);
    if (kind === 'scan') return offer('scan', files);
    await isReady;
    open(OPENS_PDF, files);
    return { type: 'gone' };
  };

  mountOpenFile(root, {
    locale,
    ...card,
    words,
    tools: shown,
    maxBytes,
    onIntent: getReady,
    look,
    open,
    release,
  });
}
