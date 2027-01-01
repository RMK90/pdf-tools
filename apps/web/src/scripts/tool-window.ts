/**
 * The whole window for a tool that asks for it, and the page as it was when it ends (docs/tools/edit-pdf.md,
 * "The whole window"). The frame stays where it is in the page, since a frame that is moved loads again. All
 * that this page learns is that a file is open, which it knows anyway.
 */

/** Of the entry in the history that stands for the open file, so that the browser's way back closes it. */
interface Entry {
  readonly toolWindow?: true;
}
const hasEntry = () => (history.state as Entry | null)?.toolWindow === true;

/** Tells the places for ads that the page is there again, or covered. */
export const WINDOW_EVENT = 'toolwindow';
export const isCovered = (): boolean => document.documentElement.dataset.window !== undefined;

/** In pixels: what the keyboard of a phone takes at least. Less than that is a bar of the browser. */
const KEYBOARD = 120;

export class ToolWindow {
  readonly #box: HTMLElement;
  readonly #onBack: () => void;
  #isOpen = false;
  /** Puts everything back. */
  #restore: (() => void)[] = [];
  /** Settles once the history is as it belongs. Going back takes the browser a moment. */
  #history = Promise.resolve();

  /**
   * "onBack" is called for the browser's way back while a file is open. The file stays until the tool says
   * that it is closed.
   */
  constructor(box: HTMLElement, onBack: () => void) {
    this.#box = box;
    this.#onBack = onBack;
    addEventListener('popstate', () => {
      if (!this.#isOpen || hasEntry()) return;
      // Whoever goes back twice leaves the page, as everywhere.
      history.pushState({ toolWindow: true } satisfies Entry, '');
      this.#onBack();
    });
  }

  /**
   * Whether this page was loaded anew while a file was open in it, which is gone with that: the browser of a
   * phone does so when it runs out of memory.
   */
  static takeLost(): boolean {
    if (!hasEntry()) return false;
    history.replaceState(null, '');
    return true;
  }

  enter(): void {
    if (this.#isOpen) return;
    this.#isOpen = true;
    this.#cover();
    void this.#history.then(() => {
      if (this.#isOpen && !hasEntry()) {
        history.pushState({ toolWindow: true } satisfies Entry, '');
      }
    });
  }

  /** Settles when another page may be shown. */
  leave(): Promise<void> {
    if (!this.#isOpen) return this.#history;
    this.#isOpen = false;
    for (const back of this.#restore.reverse()) back();
    this.#restore = [];
    document.dispatchEvent(new Event(WINDOW_EVENT));
    this.#history = this.#history.then(
      () =>
        new Promise((resolve) => {
          if (!hasEntry()) {
            resolve();
            return;
          }
          addEventListener(
            'popstate',
            () => {
              resolve();
            },
            { once: true },
          );
          history.back();
        }),
    );
    return this.#history;
  }

  #cover(): void {
    const root = document.documentElement;
    const { scrollX, scrollY } = window;
    // All but the frame and what it is in: for the eye, the keyboard and screen readers.
    for (let inner: Element = this.#box; inner !== document.body;) {
      const outer: Element | null = inner.parentElement;
      if (outer === null) break;
      for (const beside of outer.children) {
        if (beside === inner || !(beside instanceof HTMLElement) || beside.inert) continue;
        beside.inert = true;
        beside.dataset.covered = '';
        this.#restore.push(() => {
          beside.inert = false;
          delete beside.dataset.covered;
        });
      }
      inner = outer;
    }
    root.dataset.window = '';
    this.#restore.push(() => {
      delete root.dataset.window;
      scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    });
    // A frame does not hear of the edges of a phone in every browser, so this page keeps clear of them.
    const viewport = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
    if (viewport !== null) {
      const { content } = viewport;
      viewport.content = `${content}, viewport-fit=cover`;
      this.#restore.push(() => {
        viewport.content = content;
      });
    }
    this.#followKeyboard();
    document.dispatchEvent(new Event(WINDOW_EVENT));
  }

  /** Nor does it hear of the keyboard, which would lie over the lower half of it. */
  #followKeyboard(): void {
    const seen = window.visualViewport;
    if (seen === null) return;
    const { style } = this.#box;
    const follow = () => {
      const isThere = seen.scale < 1.05 && innerHeight - seen.height > KEYBOARD;
      style.setProperty('--window-top', isThere ? `${String(seen.offsetTop)}px` : '0px');
      style.setProperty('--window-height', isThere ? `${String(seen.height)}px` : '100dvh');
      this.#box.toggleAttribute('data-keyboard', isThere);
    };
    follow();
    seen.addEventListener('resize', follow);
    seen.addEventListener('scroll', follow);
    this.#restore.push(() => {
      seen.removeEventListener('resize', follow);
      seen.removeEventListener('scroll', follow);
      for (const name of ['--window-top', '--window-height']) style.removeProperty(name);
      this.#box.removeAttribute('data-keyboard');
    });
  }
}
