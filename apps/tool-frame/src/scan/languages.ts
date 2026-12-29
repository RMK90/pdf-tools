import type { Locale } from '@pdf-tools/i18n/words';
import type { ScanLanguageChoice, ScanLanguageState } from '@pdf-tools/ui';
import type { Recogniser } from '../recognise/index.ts';
import { languageForNumbers } from '../recognise/languages.ts';

/** What the data of each language takes to load. A test compares it with the files. */
export const languageBytes: Readonly<Record<Locale, number>> = {
  en: 2_952_873,
  ar: 1_661_906,
  es: 2_100_190,
  de: 1_333_102,
  it: 1_660_998,
  fr: 707_406,
  pt: 1_392_239,
};

/** For all of these together, with what reads the numbers of an Arabic page. */
export function bytesToLoad(languages: readonly Locale[]): number {
  const forNumbers = languageForNumbers(languages);
  const all = new Set([...languages, ...(forNumbers === undefined ? [] : [forNumbers])]);
  return [...all].reduce((sum, language) => sum + languageBytes[language], 0);
}

/**
 * The languages that a page reads, loaded before it has a file (docs/tools/ocr.md). Who waits for them
 * waits until they are there, also through a failure: only a person can say when to try again.
 */
export class ScanLanguages implements ScanLanguageChoice {
  #state: ScanLanguageState;
  readonly #load: (languages: readonly Locale[]) => Promise<Recogniser>;
  readonly #listeners = new Set<(state: ScanLanguageState) => void>();
  #recogniser: Recogniser | undefined;
  /** Of the languages that were asked for last. What comes for others is too late. */
  #turn = 0;

  constructor(own: Locale, load: (languages: readonly Locale[]) => Promise<Recogniser>) {
    this.#state = { own, second: undefined, status: 'waiting' };
    this.#load = load;
  }

  get state(): ScanLanguageState {
    return this.#state;
  }

  subscribe(listener: (state: ScanLanguageState) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** What there is for reading. Only to be asked for once it is ready. */
  get loaded(): { readonly languages: readonly Locale[]; readonly recogniser: Recogniser } {
    if (this.#recogniser === undefined) throw new Error('No language is loaded yet');
    return { languages: this.#chosen(), recogniser: this.#recogniser };
  }

  /** What the second language adds to what is loaded. */
  bytesOf(second?: Locale): number {
    const { own } = this.#state;
    return second === undefined
      ? bytesToLoad([own])
      : Math.max(0, bytesToLoad([own, second]) - bytesToLoad([own]));
  }

  choose(second: Locale | undefined): void {
    if (second === this.#state.second) return;
    this.#update({ second });
    this.#start();
  }

  retry(): void {
    this.#start();
  }

  /** With the next try of the whole tool. */
  again(): void {
    if (this.#state.status === 'failed') this.#start();
  }

  /** Loads them if nothing has yet. */
  ready(): Promise<void> {
    if (this.#state.status === 'waiting') this.#start();
    if (this.#state.status === 'ready') return Promise.resolve();
    return new Promise((resolve) => {
      const stop = this.subscribe(({ status }) => {
        if (status !== 'ready') return;
        stop();
        resolve();
      });
    });
  }

  end(): void {
    this.#turn++;
    this.#recogniser?.end();
    this.#recogniser = undefined;
    this.#listeners.clear();
  }

  #start(): void {
    const turn = ++this.#turn;
    this.#recogniser?.end();
    this.#recogniser = undefined;
    this.#update({ status: 'loading' });
    this.#load(this.#chosen()).then(
      (recogniser) => {
        if (turn !== this.#turn) {
          recogniser.end();
          return;
        }
        this.#recogniser = recogniser;
        this.#update({ status: 'ready' });
      },
      () => {
        if (turn === this.#turn) this.#update({ status: 'failed' });
      },
    );
  }

  #chosen(): readonly Locale[] {
    const { own, second } = this.#state;
    return second === undefined ? [own] : [own, second];
  }

  #update(change: Partial<ScanLanguageState>): void {
    this.#state = { ...this.#state, ...change };
    for (const listener of this.#listeners) listener(this.#state);
  }
}
