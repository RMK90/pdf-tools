import type { SiteConfig } from '@pdf-tools/config';
import { createPartsTranslator, createTranslator, isLocale, locales } from '@pdf-tools/i18n';
import type { FrameTool } from '@pdf-tools/tools';

export interface StandalonePage {
  /** Unencoded path with a leading and trailing slash, the same as on the shell. */
  readonly path: string;
  readonly html: string;
}

/**
 * Pages that show one tool alone, without the shell and its ads (D-026, condition 5). They are the
 * page of the frame with a few links around the tool, so both run the same code. Runs while building.
 */
export function standalonePages(
  template: string,
  tools: readonly FrameTool[],
  { SITE_NAME, origins, source }: SiteConfig,
  revision: string,
): StandalonePage[] {
  const shellUrl = (path: string) => new URL(path, origins.shell).href;

  return tools.flatMap(({ id, slugs, text }) =>
    Object.entries(text).flatMap(([locale, texts]) => {
      if (!isLocale(locale)) return [];
      const t = createTranslator(locale);
      const path = `/${locale}/${slugs[locale]}/`;
      const others = Object.keys(text)
        .filter(isLocale)
        .filter((other) => other !== locale)
        .map(
          (other) =>
            `<li><a href="${encodeURI(`/${other}/${slugs[other]}/`)}" hreflang="${other}" lang="${other}">${escape(locales[other].name)}</a></li>`,
        );
      const sourceText = createPartsTranslator(locale)('footer.source', {
        revision: revision.slice(0, 7),
      }).map((part) =>
        part.type === 'value' ? `<bdi>${escape(part.text)}</bdi>` : escape(part.text),
      );

      const head = `<title>${escape(`${texts.h1} | ${SITE_NAME}`)}</title>`;
      const header = `<header class="page-bar">
      <a href="${escape(shellUrl(`/${locale}/`))}" class="site-name"><bdi>${escape(SITE_NAME)}</bdi></a>
      <nav aria-label="${escape(t('nav.language'))}"><ul>${others.join('')}</ul></nav>
    </header>`;
      const main = `<main class="page">
      <h1>${escape(texts.h1)}</h1>
      <p>${escape(texts.description)}</p>
      <div id="tool"></div>
      <p><a href="${escape(shellUrl(path))}">${escape(t('tool.about'))}</a></p>
    </main>`;
      const footer = `<footer class="page-bar">
      <a href="${escape(`${source.repository}/tree/${revision}`)}">${sourceText.join('')}</a>
      <a href="/THIRD_PARTY_NOTICES.txt">${escape(t('footer.notices'))}</a>
    </footer>`;

      const html = template
        .replace(
          '<html>',
          () => `<html lang="${locale}" dir="${locales[locale].dir}" data-tool="${id}">`,
        )
        .replace('</head>', () => `${head}</head>`)
        .replace('<div id="tool"></div>', () => `${header}${main}${footer}`);
      return [{ path, html }];
    }),
  );
}

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};
const escape = (text: string) => text.replace(/[&<>"]/g, (character) => ENTITIES[character] ?? '');
