import type { ToolState } from '@pdf-tools/ui';

/** Times read off the changes of the tool's state, so that the tool itself measures nothing. */
export class Measurements {
  readonly #now: () => number;
  #chosenAt: number | undefined;
  #startedAt: number | undefined;
  readonly #seen = new Set<string>();
  /** From choosing files until all of them are open, in ms. */
  open: number | undefined;
  /** From choosing files until the first picture of a page. */
  firstThumbnail: number | undefined;
  /** From starting the last piece of work until its result. */
  work: number | undefined;

  constructor(now: () => number = () => performance.now()) {
    this.#now = now;
  }

  follow({ files, job }: ToolState): void {
    const isNew = files.some(({ key }) => !this.#seen.has(key));
    if (isNew) {
      for (const { key } of files) this.#seen.add(key);
      this.#chosenAt = this.#now();
      this.open = undefined;
      this.firstThumbnail = undefined;
    }
    const isOpen = files.length > 0 && files.every(({ state }) => state.type === 'ready');
    if (isOpen && this.#chosenAt !== undefined) this.open ??= this.#now() - this.#chosenAt;
    if (files.some(({ state }) => state.type === 'ready' && state.thumbnail !== undefined)) {
      this.pictureArrived();
    }
    if (job.type === 'working') this.#startedAt ??= this.#now();
    else {
      if (job.type === 'done' && this.#startedAt !== undefined) {
        this.work = this.#now() - this.#startedAt;
      }
      this.#startedAt = undefined;
    }
  }

  pictureArrived(): void {
    if (this.#chosenAt !== undefined) this.firstThumbnail ??= this.#now() - this.#chosenAt;
  }
}
