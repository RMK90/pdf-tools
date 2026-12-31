import type { Locale, ToolLabels } from '@pdf-tools/i18n/words';
import type { ScanChoice, WordScanMode } from '@pdf-tools/ui';
import { wordScanMode } from '@pdf-tools/ui/word-scan.tsx';
import { loadRecogniser } from '../recognise/index.ts';
import type { Operation, WorkspaceSetup } from '../workspace.ts';
import { ScanLanguages } from './languages.ts';
import type { Loaded } from './read-first.ts';
import { scanToWord } from './scan-to-word.ts';

/** Whether scans are read. A yes begins to load the languages. */
export class ReadScans implements ScanChoice {
  readonly isFixed: boolean;
  #isOn: boolean;
  readonly #languages: Pick<ScanLanguages, 'state' | 'subscribe' | 'ready' | 'again'>;
  readonly #listeners = new Set<(isOn: boolean) => void>();

  /** Fixed on a page that is for scans. */
  constructor(
    languages: Pick<ScanLanguages, 'state' | 'subscribe' | 'ready' | 'again'>,
    isFixed: boolean,
  ) {
    this.#languages = languages;
    this.isFixed = isFixed;
    this.#isOn = isFixed;
  }

  get isOn(): boolean {
    return this.#isOn;
  }

  turn(isOn: boolean): void {
    if (this.isFixed || isOn === this.#isOn) return;
    this.#isOn = isOn;
    if (isOn) {
      this.#languages.again();
      void this.#languages.ready();
    }
    for (const listener of this.#listeners) listener(isOn);
  }

  subscribe(listener: (isOn: boolean) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /**
   * Before a file is opened. Whoever changed their mind still waits for what is on its way, so that
   * nothing arrives while a file is open.
   */
  settled(): Promise<void> {
    if (this.#isOn) void this.#languages.ready();
    return new Promise((resolve) => {
      const stops: (() => void)[] = [];
      const look = () => {
        const { status } = this.#languages.state;
        if (this.#isOn ? status !== 'ready' : status === 'loading') return;
        for (const stop of stops) stop();
        resolve();
      };
      stops.push(this.#languages.subscribe(look), this.subscribe(look));
      look();
    });
  }
}

interface Setup {
  readonly locale: Locale;
  /** Those of the tool, and of the one that reads scans, which speaks of the languages. */
  readonly labels: ToolLabels;
  readonly reader: ToolLabels;
  readonly all: readonly Locale[];
  readonly isFixed: boolean;
  /** The work for whoever does not read scans. */
  readonly ordinary: Operation;
}

interface WordScan {
  readonly mode: WordScanMode;
  readonly setup: Pick<WorkspaceSetup, 'beforeFile' | 'operate'>;
  /** Above the field for the file. */
  readonly showsLanguages: () => boolean;
  /** For a tool that reads scans itself, and makes something else of them. */
  readonly loaded: Loaded;
}

/**
 * Reading scans on the way to a Word file (docs/tools/scan-to-word.md). Loaded only by the pages of that
 * tool, and not in a build without the recogniser.
 */
export function startWordScan({ locale, labels, reader, all, isFixed, ordinary }: Setup): WordScan {
  const languages = new ScanLanguages(locale, loadRecogniser);
  const choice = new ReadScans(languages, isFixed);
  const others = all.filter((language) => language !== locale);
  const read = scanToWord(() => languages.loaded);
  return {
    mode: wordScanMode({ locale, labels, reader, choice, languages, others }),
    setup: {
      beforeFile: {
        ready: () => choice.settled(),
        again: () => {
          if (choice.isOn) languages.again();
        },
        end: () => {
          languages.end();
        },
      },
      operate: (...task) => (choice.isOn ? read : ordinary)(...task),
    },
    // The page for scans has room for them from the start.
    showsLanguages: () => choice.isOn && !isFixed,
    loaded: () => languages.loaded,
  };
}
