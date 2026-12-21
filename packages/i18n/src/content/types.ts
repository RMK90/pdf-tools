export interface Question {
  readonly question: string;
  readonly answer: string;
}

/** The text of one page in one locale. */
export interface PageContent {
  readonly title: string;
  readonly description: string;
  readonly h1: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly faq: readonly Question[];
}

export interface ToolContent<L extends string = string> {
  /** The tool page. Needs how-to steps and questions. */
  readonly page: Readonly<Record<L, PageContent>>;
  /** Exact-need pages by variant id. How-to steps and questions may be empty. */
  readonly variants: Readonly<Record<string, Readonly<Record<L, PageContent>>>>;
}
