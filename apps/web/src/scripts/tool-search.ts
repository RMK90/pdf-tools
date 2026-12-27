import { asksForExact, matches, matchesExact } from '../lib/search.ts';

/**
 * Shows the tools of the home page that fit what is typed, and the pages for exactly that size or
 * format. Nothing leaves the page.
 */
const box = document.querySelector<HTMLElement>('[data-tool-search]');
const template = box?.querySelector('template');
if (box && template) {
  box.append(template.content.cloneNode(true));
  const input = box.querySelector('input');
  const status = box.querySelector('[role=status]');
  const rows = [...document.querySelectorAll<HTMLElement>('[data-search]')];
  const exact = [...box.querySelectorAll<HTMLElement>('[data-exact-need]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-group-panel]')];
  const rules = new Intl.PluralRules(document.documentElement.lang);
  const found = JSON.parse(box.dataset.found ?? '{}') as Record<string, string>;

  const show = (query: string) => {
    const isExact = asksForExact(query);
    for (const item of exact) {
      const { exactNeed = '', words } = item.dataset;
      // One with words of its own is found by them too, without a number.
      item.hidden = isExact
        ? !matchesExact(exactNeed, query)
        : query.trim() === '' || words === undefined || !matches(words, query);
    }
    const offered = exact.filter((item) => !item.hidden);
    for (const row of rows) {
      const isOfTool = offered.some((item) => item.dataset.of === row.dataset.toolCard);
      row.hidden = !isOfTool && !matches(row.dataset.search ?? '', query);
    }
    for (const panel of panels) panel.hidden = !panel.querySelector('[data-search]:not([hidden])');
    const count = rows.filter((row) => !row.hidden).length;
    if (status === null) return;
    if (query.trim() === '') status.textContent = '';
    else if (count === 0) status.textContent = box.dataset.none ?? '';
    else {
      const tools = (found[rules.select(count)] ?? '').replace('#', String(count));
      const lead = offered.length === 0 ? '' : ` ${box.dataset.exact ?? ''}`;
      status.textContent = tools + lead;
    }
  };

  input?.addEventListener('input', () => {
    show(input.value);
  });
  input?.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      input.value = '';
      show('');
    } else if (event.key === 'Enter' && input.value.trim() !== '') {
      // On to the page for exactly this, or the first tool found. Another Enter opens it.
      event.preventDefault();
      [...exact, ...rows]
        .find((row) => !row.hidden)
        ?.querySelector('a')
        ?.focus();
    }
  });
}
