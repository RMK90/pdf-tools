import {
  browserStorage,
  favourites,
  forgetRecent,
  recent,
  toggleFavourite,
} from '../lib/kept-tools.ts';

/** The favourite and the recent tools at the top of the home page, and the stars of the tools. */
const storage = browserStorage();
const place = document.querySelector<HTMLElement>('[data-your-tools]');
const star = document.querySelector<HTMLTemplateElement>('template[data-star]');
const cards = [...document.querySelectorAll<HTMLElement>('[data-tool-card]')];

/** The icon of a row, drawn from the same shapes and not from a copy of them. */
function iconFrom(card: HTMLElement): SVGSVGElement | undefined {
  const icon = card.querySelector('svg')?.cloneNode(true) as SVGSVGElement | undefined;
  const id = icon?.querySelector('[id]')?.id;
  if (icon === undefined || id === undefined) return icon;
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${id}`);
  icon.replaceChildren(use);
  return icon;
}

if (storage && place && star) {
  const lists = [
    { list: place.querySelector('[data-favourites]'), ids: () => favourites(storage) },
    { list: place.querySelector('[data-recent]'), ids: () => recent(storage) },
  ];
  const chip = place.querySelector('template');

  const show = () => {
    for (const { list, ids } of lists) {
      const items = ids().flatMap((id) => {
        const card = cards.find(({ dataset }) => dataset.toolCard === id);
        const link = card?.querySelector('a');
        const item = chip?.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
        const own = item?.querySelector('a');
        const name = own?.querySelector('span');
        if (!card || !link || !item || !own || !name) return [];
        own.href = link.href;
        name.textContent = link.textContent.trim();
        const icon = iconFrom(card);
        if (icon) name.before(icon);
        item.dataset.group = card.closest<HTMLElement>('[data-group]')?.dataset.group;
        return [item];
      });
      list?.querySelector('ul')?.replaceChildren(...items);
      list?.toggleAttribute('hidden', items.length === 0);
    }
    place.hidden = lists.every(({ list }) => list?.hasAttribute('hidden') ?? true);
    const own = favourites(storage);
    for (const { dataset, lastElementChild } of cards) {
      lastElementChild?.setAttribute('aria-pressed', String(own.includes(dataset.toolCard ?? '')));
    }
  };

  for (const card of cards) {
    card.append(star.content.cloneNode(true));
    const button = card.querySelector('button');
    const name = card.querySelector('a')?.textContent.trim() ?? '';
    button?.setAttribute('aria-label', (star.dataset.star ?? '').replace('#', name));
    button?.addEventListener('click', () => {
      toggleFavourite(storage, card.dataset.toolCard ?? '');
      show();
    });
  }
  place.querySelector('[data-forget]')?.addEventListener('click', () => {
    forgetRecent(storage);
    show();
    // The button is gone with the list.
    document.querySelector<HTMLElement>('#main')?.focus();
  });
  show();
  // Coming back from a tool, the browser may show this page as it was.
  addEventListener('pageshow', show);
}
