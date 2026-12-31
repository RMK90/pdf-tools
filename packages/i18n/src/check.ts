import type { Details, PageContent, ToolContent, ToolLabels } from './content/types.ts';
import type { Catalogue, Message } from './format.ts';
import { LINK } from './similarity.ts';

/** Compares every catalogue with the reference one and returns a line for each problem. */
export function checkCatalogues(
  catalogues: Readonly<Record<string, Catalogue>>,
  reference: string,
): string[] {
  const source = catalogues[reference];
  if (source === undefined) return [`${reference}: reference catalogue is missing`];

  return Object.entries(catalogues).flatMap(([locale, catalogue]) => {
    const problems = Object.keys(source)
      .filter((key) => !(key in catalogue))
      .map((key) => `missing key "${key}"`);

    for (const [key, message] of Object.entries(catalogue)) {
      const original = source[key];
      if (original === undefined) {
        problems.push(`extra key "${key}"`);
      } else if (typeof message !== typeof original) {
        problems.push(`"${key}" is a plural in only one of the two locales`);
      } else {
        problems.push(
          ...checkMessage(locale, message, original).map((problem) => `"${key}" ${problem}`),
        );
      }
    }
    return problems.map((problem) => `${locale}: ${problem}`);
  });
}

function checkMessage(locale: string, message: Message, original: Message): string[] {
  const forms = formsOf(message);
  if ([...forms.values()].some((text) => text.trim() === '')) return ['is blank'];

  const problems: string[] = [];
  const expected = placeholdersOf(original);
  const actual = placeholdersOf(message);
  if (expected.join() !== actual.join()) {
    problems.push(`has placeholders [${actual.join(', ')}], expected [${expected.join(', ')}]`);
  }

  if (typeof message !== 'string') {
    const required = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    for (const category of required) {
      if (!forms.has(category)) problems.push(`lacks the plural form "${category}"`);
    }
    for (const [category, text] of forms) {
      if (!required.includes(category as Intl.LDMLPluralRule)) {
        problems.push(`has the plural form "${category}", which the locale does not use`);
      }
      // A form may spell the number out ("two pages"), so only "count" may be left out.
      const missing = actual.filter((name) => name !== 'count' && !text.includes(`{${name}}`));
      if (missing.length > 0) {
        problems.push(`plural form "${category}" lacks {${missing.join('}, {')}}`);
      }
    }
  }
  return problems;
}

function formsOf(message: Message): Map<string, string> {
  if (typeof message === 'string') return new Map([['', message]]);
  const entries: [string, string | undefined][] = Object.entries(message);
  return new Map(entries.filter((entry): entry is [string, string] => entry[1] !== undefined));
}

function placeholdersOf(message: Message): string[] {
  const names = [...formsOf(message).values()].flatMap((text) =>
    [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? ''),
  );
  return [...new Set(names)].sort();
}

/** Checks that every page has complete text in every locale. The first locale is the reference. */
export function checkContent(
  content: Readonly<Record<string, ToolContent>>,
  everyLocale: readonly string[],
): string[] {
  /** Whoever has no such page cannot lead to it, such as "pdf-to-excel/scan". */
  const isInSome = (target: string) => {
    const [tool = '', variant = ''] = target.split('/');
    const texts = content[tool]?.variants[variant];
    return texts !== undefined && everyLocale.some((locale) => texts[locale] === undefined);
  };
  return Object.entries(content).flatMap(
    ([id, { only, page, labels, name, summary, keywords, variants }]) => {
      const locales = everyLocale.filter((locale) => only?.includes(locale) ?? true);
      return [
        ...checkPage(id, page, locales, { needsLists: true, isInSome }),
        // The types promise both. This check exists for when they are bypassed.
        ...Object.entries({ name, summary }).flatMap(([field, text]) =>
          locales
            .filter((locale) =>
              isBlank((text as Partial<Record<string, string>> | undefined)?.[locale]),
            )
            .map((locale) => `${id} (${locale}): "${field}" is missing or blank`),
        ),
        ...locales
          .filter((locale) => {
            const words = (keywords as Partial<Record<string, readonly string[]>> | undefined)?.[
              locale
            ];
            return words === undefined || words.length === 0 || words.some(isBlank);
          })
          .map((locale) => `${id} (${locale}): "keywords" are missing or blank`),
        ...checkLabels(id, labels, locales),
        ...Object.entries(variants).flatMap(([variant, text]) =>
          // One language can have a page that others lack. The registry check knows which.
          checkPage(
            `${id}/${variant}`,
            text,
            locales.filter((locale) => text[locale] !== undefined),
            { needsLists: false, isInSome },
          ),
        ),
      ];
    },
  );
}

function checkPage(
  id: string,
  byLocale: Readonly<Partial<Record<string, PageContent>>>,
  locales: readonly string[],
  {
    needsLists,
    isInSome,
  }: { readonly needsLists: boolean; readonly isInSome: (target: string) => boolean },
): string[] {
  const reference = byLocale[locales[0] ?? ''];

  return locales.flatMap((locale) => {
    // The types promise complete text. This check exists for when they are bypassed.
    const text: Partial<PageContent> | undefined = byLocale[locale];
    if (text === undefined) return [`${id} (${locale}): content is missing`];

    const problems: string[] = [];
    for (const field of ['title', 'description', 'h1', 'intro'] as const) {
      if (isBlank(text[field])) problems.push(`"${field}" is missing or blank`);
    }
    for (const field of ['howTo', 'faq', 'goodToKnow'] as const) {
      const items = text[field];
      const wanted = reference?.[field].length ?? 0;
      if (items === undefined) {
        problems.push(`"${field}" is missing`);
      } else if (items.length !== wanted) {
        problems.push(`"${field}" has ${String(items.length)} items, expected ${String(wanted)}`);
      } else if (needsLists && items.length === 0) {
        problems.push(`"${field}" is empty`);
      }
    }
    if (text.howTo?.some(isBlank)) problems.push('"howTo" has a blank step');
    if (text.goodToKnow?.some(isBlank)) problems.push('"goodToKnow" has a blank line');
    if (text.faq?.some(({ question, answer }) => isBlank(question) || isBlank(answer))) {
      problems.push('"faq" has a blank question or answer');
    }
    const leadsTo = (faq: PageContent['faq'] | undefined) =>
      faq?.map(({ next }) => (next === undefined || isInSome(next.tool) ? '' : next.tool)).join();
    if (leadsTo(text.faq) !== leadsTo(reference?.faq)) {
      problems.push('"faq" leads to other tools than in the reference');
    }
    if (text.faq?.some(({ next }) => next !== undefined && !hasLink(next.text))) {
      problems.push(`"faq" has a sentence without one "${LINK}", or with nothing else`);
    }
    problems.push(...checkDetails(text.details, reference?.details));
    const first = locales[0] ?? '';
    const said = { [first]: reference?.scans ?? {}, [locale]: text.scans ?? {} };
    problems.push(...checkCatalogues(said, first).map((one) => `"scans" ${one}`));
    return problems.map((problem) => `${id} (${locale}): ${problem}`);
  });
}

function checkDetails(details: Details | undefined, reference: Details | undefined): string[] {
  if (details === undefined) {
    return reference === undefined ? [] : ['"details" is missing'];
  }
  const { heading, note, items, next } = details;
  const problems: string[] = [];
  const texts = [heading, note, next.text, ...items.flatMap(({ name, text }) => [name, text])];
  if (texts.some(isBlank)) problems.push('"details" has a blank text');
  const isAnother = items.length !== (reference?.items.length ?? 0);
  if (reference?.isLocal === true ? items.length === 0 : isAnother) {
    problems.push('"details" has another number of items');
  }
  if (!hasLink(next.text)) problems.push(`"details" leads on without one "${LINK}"`);
  if (next.variant !== reference?.next.variant) problems.push('"details" leads to another page');
  return problems;
}

/** The texts of options are checked against the tool registry, in packages/tools. */
function checkLabels(
  id: string,
  byLocale: Readonly<Record<string, ToolLabels>>,
  locales: readonly string[],
): string[] {
  const saidIn = (of: 'says' | 'scans' | 'more') =>
    Object.fromEntries(
      locales.map((locale) => {
        const labels = byLocale[locale];
        return [locale, (of === 'more' ? labels?.more?.says : labels?.[of]) ?? {}];
      }),
    );
  return [
    ...locales.flatMap((locale) =>
      (['start', 'working', 'done'] as const)
        .filter((name) => isBlank(byLocale[locale]?.[name]))
        .map((name) => `${id} (${locale}): label "${name}" is missing or blank`),
    ),
    // They are messages like those of the interface, and are held to the same.
    ...(['says', 'scans', 'more'] as const).flatMap((of) =>
      checkCatalogues(saidIn(of), locales[0] ?? '').map((one) => `${id}: ${one}`),
    ),
  ];
}

/** A sentence with words of its own and one place for the link. */
function hasLink(text: string): boolean {
  const pieces = text.split(LINK);
  return pieces.length === 2 && !isBlank(pieces.join(''));
}

function isBlank(text: string | undefined): boolean {
  return text === undefined || text.trim() === '';
}
