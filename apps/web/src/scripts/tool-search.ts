import { matches } from '../lib/search.ts';

/** Shows the tools of the home page that fit what is typed. Nothing leaves the page. */
const box = document.querySelector<HTMLElement>('[data-tool-search]');
const template = box?.querySelector('template');
if (box && template) {
  box.append(template.content.cloneNode(true));
  const input = box.querySelector('input');
  const status = box.querySelector('[role=status]');
  const rows = [...document.querySelectorAll<HTMLElement>('[data-search]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-group-panel]')];
  const rules = new Intl.PluralRules(document.documentElement.lang);
  const found = JSON.parse(box.dataset.found ?? '{}') as Record<string, string>;

  const show = (query: string) => {
    for (const row of rows) row.hidden = !matches(row.dataset.search ?? '', query);
    for (const panel of panels) panel.hidden = !panel.querySelector('[data-search]:not([hidden])');
    const count = rows.filter((row) => !row.hidden).length;
    if (status === null) return;
    if (query.trim() === '') status.textContent = '';
    else if (count === 0) status.textContent = box.dataset.none ?? '';
    else status.textContent = (found[rules.select(count)] ?? '').replace('#', String(count));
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
      // On to the first tool that was found. Another Enter opens it.
      event.preventDefault();
      rows
        .find((row) => !row.hidden)
        ?.querySelector('a')
        ?.focus();
    }
  });
}
