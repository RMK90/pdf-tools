/** What a page has of its own, before text recognition (docs/tools/text-layer.md, "A page that has text"). */
export type TextState =
  /** Not one sign. */
  | 'none'
  /** A picture of a page with a few signs on it, such as a number or a stamp. It counts as a scan. */
  | 'few'
  /** Text that the page shows. */
  | 'text'
  /** Unseen text, as an earlier recognition leaves it. */
  | 'layer';

/** Pages that got no text layer and are as they were. All pages here are counted from 0. */
export interface LeftAlone {
  /** They show text of their own. */
  readonly hadText: readonly number[];
  /** They have an unseen layer already. */
  readonly hadLayer: readonly number[];
  /** Nothing was recognised on them, or only what the page says itself. */
  readonly withoutWords: readonly number[];
}

export type TextLayer =
  | ({ readonly outcome: 'nothing' } & LeftAlone)
  | ({
      readonly outcome: 'done';
      readonly file: Blob;
      /** The pages that got a layer. */
      readonly pages: readonly number[];
      readonly wasSigned: boolean;
    } & LeftAlone)
  | {
      /** The finished copy did not pass its check. There is no file. */
      readonly outcome: 'refused';
      /** "text": the layer does not say what was recognised. "look": a page looks different. */
      readonly reason: 'text' | 'look' | 'other';
      /** Where, if it is one page. */
      readonly page?: number;
    };
