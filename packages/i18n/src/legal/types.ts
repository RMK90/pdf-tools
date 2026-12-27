/**
 * A paragraph, or a list. Texts may hold {operator}, {email}, {hosting}, {law}, {languages}, {source},
 * {googlePartnerSites} and {googleAdSettings}, which the page fills in. {email}, {source} and the last
 * two become links.
 */
export type LegalBlock = string | readonly string[];

export interface LegalSection {
  /** The address of the section in the page, the same in every language. */
  readonly id: string;
  readonly heading: string;
  readonly body: readonly LegalBlock[];
}

export interface LegalText {
  readonly title: string;
  readonly description: string;
  readonly h1: string;
  readonly intro: string;
  readonly sections: readonly LegalSection[];
}

export type LegalContent<L extends string = string> = Readonly<Record<L, LegalText>>;

export const legalValues = [
  'operator',
  'email',
  'hosting',
  'law',
  'languages',
  'source',
  'googlePartnerSites',
  'googleAdSettings',
] as const;
export type LegalValue = (typeof legalValues)[number];
