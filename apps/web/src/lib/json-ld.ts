import type { PageContent } from '@pdf-tools/i18n';

export interface JsonLdInput {
  /** An app unless said otherwise. */
  readonly type?: 'WebPage';
  /** Of an article. It has no author: the site stands for it. */
  readonly guide?: {
    readonly checked: string;
    readonly publisher: { readonly name: string; readonly url: string };
  };
  readonly url: string;
  readonly locale: string;
  readonly name: string;
  readonly description: string;
  readonly howTo: PageContent['howTo'];
  readonly faq: PageContent['faq'];
}

export interface JsonLd {
  readonly '@context': string;
  readonly '@graph': readonly { readonly '@type': string; readonly [key: string]: unknown }[];
}

export function buildJsonLd(input: JsonLdInput): JsonLd {
  const { type, guide, url, locale, name, description, howTo, faq } = input;
  const app = {
    '@type': 'WebApplication',
    name,
    description,
    url,
    inLanguage: locale,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
  };
  const article = guide && {
    '@type': 'Article',
    headline: name,
    description,
    url,
    mainEntityOfPage: url,
    inLanguage: locale,
    dateModified: guide.checked,
    publisher: { '@type': 'Organization', ...guide.publisher },
    isAccessibleForFree: true,
  };
  const page = { '@type': 'WebPage', name, description, url, inLanguage: locale };
  const graph: JsonLd['@graph'][number][] = [article ?? (type === 'WebPage' ? page : app)];
  if (howTo.length > 0) {
    graph.push({
      '@type': 'HowTo',
      name,
      inLanguage: locale,
      step: howTo.map((text, index) => ({ '@type': 'HowToStep', position: index + 1, text })),
    });
  }
  if (faq.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      inLanguage: locale,
      mainEntity: faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** JSON that is safe inside a script element: "<" cannot start a closing tag. Marks for the direction of a text are for eyes. */
export function serialiseJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/[\u2066-\u2069]/g, '')
    .replaceAll('<', '\\u003c');
}
