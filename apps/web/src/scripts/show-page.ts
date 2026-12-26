/**
 * Shows the page of another tool around the frame, without loading the frame again: it holds the result
 * that a person goes on with, which this page knows nothing about. Everything but the frame and the
 * places for ads is replaced by what the site serves at that address.
 */
export async function showPage(path: string): Promise<void> {
  const number = ++latest;
  let other: Document;
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error('The page did not load');
    other = new DOMParser().parseFromString(await response.text(), 'text/html');
  } catch {
    // Without a network the tool still works. The texts of the tool before it would be wrong.
    if (number === latest) hideTexts();
    return;
  }
  // Somebody went on once more in the meantime.
  if (number !== latest) return;

  for (const part of document.querySelectorAll<HTMLElement>('[data-part]')) {
    const { part: name = '' } = part.dataset;
    const found = other.querySelector(`[data-part="${name}"]`);
    if (found) part.replaceWith(document.adoptNode(found));
  }
  for (const old of document.head.querySelectorAll(OF_THE_PAGE)) old.remove();
  document.head.append(...other.head.querySelectorAll(OF_THE_PAGE));

  const frame = document.querySelector<HTMLElement>('#tool-frame iframe');
  const next = other.querySelector<HTMLElement>('#tool-frame iframe');
  // The frame stays where it is and is not told to load anything. A new try would load the new tool.
  for (const { name } of [...(frame?.attributes ?? [])]) {
    if (/^data-(?!status)/.test(name)) frame?.removeAttribute(name);
  }
  for (const { name, value } of next?.attributes ?? []) {
    if (name.startsWith('data-') || name === 'title') frame?.setAttribute(name, value);
  }
  const label = other.querySelector('#tool-frame')?.getAttribute('aria-label');
  if (label) document.querySelector('#tool-frame')?.setAttribute('aria-label', label);

  history.pushState(null, '', path);
  shown = location.pathname;
}

let latest = 0;
let shown = location.pathname;

/** What the head of a page says about that page alone. */
const OF_THE_PAGE =
  'title, meta[name=description], meta[name=robots], meta[property^="og:"], link[rel=canonical], link[rel=alternate], script[type="application/ld+json"]';

function hideTexts(): void {
  for (const part of document.querySelectorAll<HTMLElement>(
    '[data-part=top], [data-part=steps], [data-part=about]',
  )) {
    part.hidden = true;
  }
}

// Back and forward load the page of the tool there, which starts empty. Not for a place in this page.
addEventListener('popstate', () => {
  if (location.pathname !== shown) location.reload();
});
