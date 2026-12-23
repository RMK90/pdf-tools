import type { PageContent } from '@pdf-tools/i18n';

export interface JsonLdInput {
  /** An app unless said otherwise. */
  readonly type?: 'WebPage';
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
  const { type, url, locale, name, description, howTo, faq } = input;
  if (type === 'WebPage') {
    const page = { '@type': type, name, description, url, inLanguage: locale };
    return { '@context': 'https://schema.org', '@graph': [page] };
  }
  const graph: JsonLd['@graph'][number][] = [
    {
      '@type': 'WebApplication',
      name,
      description,
      url,
      inLanguage: locale,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    },
  ];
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

/** JSON that is safe inside a script element: "<" cannot start a closing tag. */
export function serialiseJsonLd(value: unknown): string {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}
