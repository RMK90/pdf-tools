import type { Locale } from '../locales.ts';

/** The languages that guides are written in. Another one comes when a guide has proven itself. */
export type GuideLocale = Extract<Locale, 'en' | 'ar'>;

/** A sentence that leads to a tool, with "{page}" where its link goes. */
interface Next {
  readonly text: string;
  readonly tool: string;
}

export interface GuideSection {
  readonly id: string;
  readonly heading: string;
  /** A paragraph, or a list of points. A point in two parts begins with its name. */
  readonly body: readonly (string | readonly (string | readonly [name: string, text: string])[])[];
  readonly next?: Next;
}

export interface GuideText {
  readonly title: string;
  readonly description: string;
  readonly h1: string;
  readonly intro: string;
  /** What the guide found. It stands on the first screen. */
  readonly table: {
    readonly caption: string;
    readonly head: readonly [name: string, count: string];
    readonly rows: readonly (readonly [name: string, count: string])[];
  };
  readonly sections: readonly GuideSection[];
  /** On the page of a tool that leads here, with "{page}" for this guide. */
  readonly fromTool: string;
}

/** The words around the guides. */
export interface GuideWords {
  /** The list of guides, also its name in the footer. */
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly h1: string;
  readonly intro: string;
  /** With "{date}". */
  readonly checked: string;
}
