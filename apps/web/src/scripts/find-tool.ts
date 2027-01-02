import { find, type Entry } from '../lib/find.ts';

/**
 * The search of the home page with "Open a file": a field with a list below it, as a combobox works everywhere. The
 * arrows choose, Enter opens, Escape closes. The list lies over the page, so nothing moves.
 */
interface Option extends Entry {
  readonly link: HTMLAnchorElement;
}

const box = document.querySelector<HTMLElement>('[data-find]');
const field = box?.querySelector<HTMLTemplateElement>('template[data-field]');
const entries = box?.querySelector<HTMLTemplateElement>('template[data-entries]');
if (box && field && entries) {
  box.append(field.content.cloneNode(true));
  const options = [...entries.content.querySelectorAll<HTMLAnchorElement>('a')].map(
    (link): Option => ({
      link,
      tool: link.dataset.tool ?? '',
      variant: link.dataset.variant,
      name: link.querySelector('strong')?.textContent ?? '',
      words: link.dataset.words ?? '',
      ownWords: link.dataset.own,
    }),
  );
  start(box, options);
}

function start(box: HTMLElement, options: readonly Option[]): void {
  const input = box.querySelector('input');
  const list = box.querySelector<HTMLElement>('[role=listbox]');
  const drop = list?.parentElement;
  const none = list?.nextElementSibling;
  const status = box.querySelector('[role=status]');
  if (!input || !list || !drop || !none || !status) return;
  const { lang } = document.documentElement;
  const found = JSON.parse(box.dataset.found ?? '{}') as Record<string, string>;
  const number = new Intl.NumberFormat(lang, { numberingSystem: 'latn', useGrouping: false });
  let shown: HTMLAnchorElement[] = [];
  let chosen = 0;

  /** The page of a tool takes a size over that has no page of its own, see "init.size" of the frame. */
  const linkTo = ({ entry, size }: ReturnType<typeof find<Option>>[number], at: number) => {
    const link = entry.link.cloneNode(true) as HTMLAnchorElement;
    link.id = `find-${String(at)}`;
    if (size === undefined) return link;
    const { pdfTo = '', imageTo = '', kb = '', mb = '' } = box.dataset;
    const text = (size.unit === 'kb' ? kb : mb).replace('#', () => number.format(size.amount));
    const name = link.querySelector('strong');
    const sentence = entry.tool === 'resize-image' ? imageTo : pdfTo;
    if (name) name.textContent = sentence.replace('{size}', () => text);
    link.querySelector('small')?.remove();
    // Written out: what comes from a template has no address of its own to change.
    link.setAttribute('href', `${link.getAttribute('href') ?? ''}#${size.id}`);
    return link;
  };

  const choose = (at: number) => {
    shown[chosen]?.setAttribute('aria-selected', 'false');
    chosen = at;
    const link = shown[at];
    if (link === undefined) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    link.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', link.id);
    link.scrollIntoView({ block: 'nearest' });
  };

  const close = () => {
    drop.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };

  const show = () => {
    const query = input.value.trim();
    shown = query === '' ? [] : find(options, query).map(linkTo);
    list.replaceChildren(...shown);
    const isEmpty = query !== '' && shown.length === 0;
    none.toggleAttribute('hidden', !isEmpty);
    list.hidden = isEmpty;
    if (query === '') {
      close();
      status.textContent = '';
      return;
    }
    drop.hidden = false;
    drop.scrollTop = 0;
    input.setAttribute('aria-expanded', String(!isEmpty));
    choose(0);
    const form = new Intl.PluralRules(lang).select(shown.length);
    status.textContent = isEmpty
      ? (box.dataset.none ?? '')
      : (found[form] ?? found.other ?? '').replace('{count}', number.format(shown.length));
  };

  input.addEventListener('input', show);
  input.addEventListener('focus', () => {
    if (drop.hidden) show();
  });
  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    const last = shown.length - 1;
    if (event.key === 'Escape') {
      // First the list, then what was typed.
      if (drop.hidden) input.value = '';
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (last < 0) return;
      event.preventDefault();
      if (drop.hidden) show();
      else if (event.key === 'ArrowDown') choose(chosen === last ? 0 : chosen + 1);
      else choose(chosen === 0 ? last : chosen - 1);
    } else if (event.key === 'Enter' && !drop.hidden) {
      event.preventDefault();
      shown[chosen]?.click();
    }
  });
  // Not when the window loses the focus: whoever comes back finds the list as it was.
  document.addEventListener('pointerdown', ({ target }) => {
    if (target instanceof Node && !box.contains(target)) close();
  });
  input.addEventListener('blur', ({ relatedTarget }) => {
    if (relatedTarget instanceof Node && !box.contains(relatedTarget)) close();
  });
}
