import { matches } from '../lib/search.ts';

/** Shows the rows of the tables of photo sizes that fit what is typed. Nothing leaves the page. */
const box = document.querySelector<HTMLElement>('[data-photo-filter]');
const template = box?.querySelector('template');
if (box && template) {
  box.append(template.content.cloneNode(true));
  const input = box.querySelector('input');
  const status = box.querySelector('[role=status]');
  const rows = [...document.querySelectorAll<HTMLElement>('[data-row]')];
  // A heading without rows below it says nothing: of the countries, and of a whole table.
  const parts = [
    ...document.querySelectorAll<HTMLElement>('[data-photo-tables] tbody, [data-photo-tables]'),
  ];

  const show = (query: string) => {
    const isAll = query.trim() === '';
    for (const row of rows) row.hidden = !isAll && !matches(row.dataset.row ?? '', query);
    for (const part of parts) part.hidden = !part.querySelector('[data-row]:not([hidden])');
    if (status === null) return;
    const count = rows.filter((row) => !row.hidden).length;
    const { found = '', none = '' } = box.dataset;
    status.textContent = isAll ? '' : count === 0 ? none : found.replace('{count}', String(count));
  };
  const clear = () => {
    if (input) input.value = '';
    show('');
  };

  input?.addEventListener('input', () => {
    show(input.value);
  });
  input?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) clear();
  });
  // A link to a country has to find its row.
  document.querySelector('[data-jump]')?.addEventListener('click', clear);
}
