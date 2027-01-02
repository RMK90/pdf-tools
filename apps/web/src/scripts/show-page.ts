/**
 * Shows the page of another tool around the frame, without loading the frame again: it holds the file or the
 * result that a person goes on with, which this page knows nothing about. Everything but the frame and the places
 * for ads is replaced by what the site serves at that address.
 */
export async function showPage(path: string): Promise<void> {
  const number = ++latest;
  let other: Document;
  try {
    other = new DOMParser().parseFromString(await loadPage(path), 'text/html');
    if (isHome()) await takeStyles(other);
  } catch {
    // Without a network the tool still works. The texts of the page before it would be wrong.
    if (number === latest) hideTexts();
    return;
  }
  // Somebody went on once more in the meantime.
  if (number !== latest) return;

  const frame = document.querySelector<HTMLElement>('#tool-frame iframe');
  const next = other.querySelector<HTMLElement>('#tool-frame iframe');
  const wasHome = isHome();
  if (wasHome) replaceAround(other);
  for (const part of document.querySelectorAll<HTMLElement>('[data-part]')) {
    const { part: name = '' } = part.dataset;
    const found = other.querySelector(`[data-part="${name}"]`);
    if (found) part.replaceWith(document.adoptNode(found));
  }
  for (const old of document.head.querySelectorAll(OF_THE_PAGE)) old.remove();
  document.head.append(...other.head.querySelectorAll(OF_THE_PAGE));

  // The frame stays where it is and is not told to load anything. A new try would load the new tool.
  for (const { name } of [...(frame?.attributes ?? [])]) {
    if (/^data-(?!status)/.test(name)) frame?.removeAttribute(name);
  }
  for (const { name, value } of next?.attributes ?? []) {
    if (name.startsWith('data-') || name === 'title' || name === 'class')
      frame?.setAttribute(name, value);
  }
  const label = other.querySelector('#tool-frame')?.getAttribute('aria-label');
  if (label) document.querySelector('#tool-frame')?.setAttribute('aria-label', label);

  history.pushState(null, '', path);
  shown = location.pathname;
  if (wasHome) document.dispatchEvent(new Event(PAGE_EVENT));
}

/** Said on the document when the page of a tool has taken the place of the home page, with places of its own. */
export const PAGE_EVENT = 'pagetaken';

let latest = 0;
let shown = location.pathname;
const loaded = new Map<string, Promise<string>>();

/** In milliseconds. After that, the tool is there without its texts. */
const PAGE_LIMIT = 5_000;

/** The page at an address, asked for once. Somebody who is about to go there can ask for it before. */
export function loadPage(path: string): Promise<string> {
  const known = loaded.get(path);
  if (known !== undefined) return known;
  const page = fetch(path, { signal: AbortSignal.timeout(PAGE_LIMIT) }).then((response) => {
    if (!response.ok) throw new Error('The page did not load');
    return response.text();
  });
  loaded.set(path, page);
  // Another try asks again.
  page.catch(() => loaded.delete(path));
  return page;
}

/** What the head of a page says about that page alone. */
const OF_THE_PAGE =
  'title, meta[name=description], meta[name=robots], meta[property^="og:"], link[rel=canonical], link[rel=alternate], script[type="application/ld+json"]';

/** The home page, whose card is the same frame as that of a tool. */
const isHome = () => document.querySelector('[data-open-card]') !== null;

/** Loads the page of a tool that may follow, and its styles, so that nothing is asked for when it does. */
export async function preparePage(path: string): Promise<void> {
  const other = new DOMParser().parseFromString(await loadPage(path), 'text/html');
  await addStyles(other, 'not all');
}

/** Those that only the page of a tool has. Without them it would be drawn wrong for a moment. */
async function takeStyles(other: Document): Promise<void> {
  await addStyles(other, 'all');
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[media="not all"]'))
    link.media = 'all';
}

const added = new Map<string, Promise<void>>();

/** With "not all" they are loaded, and change nothing yet. */
async function addStyles(other: Document, media: 'all' | 'not all'): Promise<void> {
  const sheets = 'link[rel=stylesheet]';
  for (const { href } of document.querySelectorAll<HTMLLinkElement>(sheets))
    if (!added.has(href)) added.set(href, Promise.resolve());
  await Promise.all(
    [...other.querySelectorAll(sheets)].map((one) => {
      const { href } = new URL(one.getAttribute('href') ?? '', location.href);
      const known = added.get(href);
      if (known !== undefined) return known;
      const loads = new Promise<void>((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.media = media;
        link.href = href;
        link.onload = () => {
          resolve();
        };
        link.onerror = () => {
          link.remove();
          added.delete(href);
          reject(new Error('A style did not load'));
        };
        document.head.append(link);
      });
      added.set(href, loads);
      return loads;
    }),
  );
}

/**
 * Everything around the frame, level by level, up to <main>: a frame that is moved in the page loads again. So the
 * home page has the frame as deep in it as the page of a tool, which a test compares.
 */
function replaceAround(other: Document): void {
  let own: Element | null = document.querySelector('#tool-frame iframe');
  let next: Element | null = other.querySelector('#tool-frame iframe');
  while (own && next && own.id !== 'main') {
    const inside = (one: Element) => one.parentElement;
    for (const beside of [...(inside(own)?.children ?? [])]) if (beside !== own) beside.remove();
    let isBefore = true;
    for (const beside of [...(inside(next)?.children ?? [])]) {
      if (beside === next) isBefore = false;
      // Its scripts have run, or belong to what was not here.
      else if (beside.localName === 'script') continue;
      else if (isBefore) own.before(document.adoptNode(beside));
      else inside(own)?.append(document.adoptNode(beside));
    }
    own = inside(own);
    next = inside(next);
    if (own === null || next === null || own.id === 'main') continue;
    // What the tool or its script has set stays: "data-frame", "data-fills", "data-window".
    for (const name of ['class', 'style', 'data-open-card', 'data-over']) {
      const value = next.getAttribute(name);
      if (value === null) own.removeAttribute(name);
      else own.setAttribute(name, value);
    }
  }
  const box = document.querySelector('#tool-frame');
  if (box?.hasAttribute('data-fills')) box.scrollIntoView({ block: 'start', behavior: 'instant' });
  else scrollTo({ top: 0, behavior: 'instant' });
}

function hideTexts(): void {
  const parts = '[data-part=top], [data-part=steps], [data-part=about]';
  for (const part of document.querySelectorAll<HTMLElement>(parts)) part.hidden = true;
  if (!isHome()) return;
  for (let own = document.querySelector('#tool-frame iframe'); own && own.id !== 'main';) {
    for (const beside of own.parentElement?.children ?? [])
      if (beside !== own && beside instanceof HTMLElement) beside.style.display = 'none';
    own = own.parentElement;
  }
}

// Back and forward load the page of the tool there, which starts empty. Not for a place in this page.
addEventListener('popstate', () => {
  if (location.pathname !== shown) location.reload();
});
