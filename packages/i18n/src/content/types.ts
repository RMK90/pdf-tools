import type { Message } from '../format.ts';

export interface Question {
  readonly question: string;
  readonly answer: string;
  /**
   * A tool that does what is asked. "{page}" in the sentence becomes a link with the name of its page,
   * wherever the language puts it.
   */
  readonly next?: { readonly text: string; readonly tool: string };
}

/** What is true of one exact need and of no other, from what was measured for it. */
export interface Details {
  readonly heading: string;
  /** How it was measured. */
  readonly note: string;
  readonly items: readonly { readonly name: string; readonly text: string }[];
  /** Said once, in English: each language names its own countries, so their number can differ. */
  readonly isLocal?: true;
  /** Where to go when this is not enough, with "{page}" for the link, as in a question. */
  readonly next: {
    readonly text: string;
    /** Another variant of the tool. The page of the tool itself when left out. */
    readonly variant?: string;
  };
}

/** The text of one page in one locale. */
export interface PageContent {
  readonly title: string;
  readonly description: string;
  readonly h1: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly faq: readonly Question[];
  /** Rare facts, one line each: what is kept, what is lost, limits. Below the questions. */
  readonly goodToKnow: readonly string[];
  /** Pages for an exact need have them. */
  readonly details?: Details;
  /** Of a page for an exact need: other words that find it on the home page, and it alone. */
  readonly keywords?: readonly string[];
  /** Of a page with a card on the home page: the line below its name. */
  readonly summary?: string;
  /** Of a page that alone reads scans: what the tool says there. Beside "scans" of its labels. */
  readonly scans?: Readonly<Record<string, Message>>;
}

/** Texts of one option of a tool. */
export interface OptionLabels {
  /** Of a text: what people often write, to be put in with one click. */
  readonly starts?: readonly string[];
  readonly label: string;
  /** Only for an option with a fixed set of values: a text for each value. */
  readonly choices?: Readonly<Record<string, string>>;
  /** Optional, for a choice that needs saying what it does. Then every choice has one. */
  readonly hints?: Readonly<Record<string, string>>;
}

/** What the tool itself says, as opposed to the page around it. */
export interface ToolLabels {
  /** The button that starts the work. */
  readonly start: string;
  readonly working: string;
  readonly done: string;
  /** By the name of the option in the tool registry. */
  readonly options: Readonly<Record<string, OptionLabels>>;
  /** Sentences of this tool alone. They are only in the languages that it has, and in builds with it. */
  readonly says?: Readonly<Record<string, Message>>;
  /**
   * What it says where it can read scans first, or leads to the tool that does. Only in builds with a page
   * or a tool for that.
   */
  readonly scans?: Readonly<Record<string, Message>>;
  /** What is said only in builds with an option that waits on staging, see "more.ts". */
  readonly more?: MoreLabels;
}

/** Texts for one option of a tool that some builds have and others do not. */
export interface MoreLabels {
  /** Its name in the registry. */
  readonly option: string;
  readonly options: Readonly<Record<string, OptionLabels>>;
  readonly says: Readonly<Record<string, Message>>;
  /** In place of those of the page of the tool. */
  readonly page: Partial<PageContent>;
}

/** Everything about one tool in one language: one file in the folder of that language. */
export interface LocalContent {
  /** The tool page. Needs how-to steps and questions. */
  readonly page: PageContent;
  readonly labels: ToolLabels;
  /** Its name in two or three words, for a button that leads to it. */
  readonly name: string;
  /** One short line on what the tool does, for its card on the home page. */
  readonly summary: string;
  /** Other words people may search for on the home page. A list of its own in each language. */
  readonly keywords: readonly string[];
  /** Exact-need pages by variant id. */
  readonly variants: Readonly<Record<string, PageContent>>;
}

/** The same in every language, as the sites read it. */
export interface ToolContent<L extends string = string> {
  /**
   * The languages that the tool is written in, when it is not in all. In the others its texts are empty,
   * and it has no address, so nothing leads to it.
   */
  readonly only?: readonly string[];
  readonly page: Readonly<Record<L, PageContent>>;
  readonly labels: Readonly<Record<L, ToolLabels>>;
  readonly name: Readonly<Record<L, string>>;
  readonly summary: Readonly<Record<L, string>>;
  readonly keywords: Readonly<Record<L, readonly string[]>>;
  /** A page for an exact need can be there in some languages alone, see "only" in the registry. */
  readonly variants: Readonly<Record<string, Readonly<Partial<Record<L, PageContent>>>>>;
}
