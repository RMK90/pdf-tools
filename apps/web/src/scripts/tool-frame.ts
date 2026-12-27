import { listen, parseFrameMessage, send } from '@pdf-tools/frame-protocol';
import { photoLink } from '../lib/photo-link.ts';
import { showPage } from './show-page.ts';

/** How long the tool may take to say that it is there. The same time is in "global.css". */
const START_LIMIT = 10_000;

const box = document.querySelector<HTMLElement>('#tool-frame');
const frame = box?.querySelector('iframe');
const recovery = box?.querySelector('form');

if (box && frame?.dataset.src !== undefined) {
  const { origin } = new URL(frame.dataset.src);
  let timer = 0;
  /** Loaded once the tool is there, so that the tool does not wait for it. */
  let kept: Promise<typeof import('../lib/kept-tools.ts')> | undefined;

  /** For the recent tools of the home page. Nothing depends on it. */
  const remember = async (tool: string | undefined) => {
    try {
      const { addRecent, browserStorage } = (await kept) ?? {};
      const storage = browserStorage?.();
      if (storage && tool !== undefined) addRecent?.(storage, tool);
    } catch {
      // The script did not load.
    }
  };

  /** Loads the tool, for the first time or again. */
  const start = () => {
    box.dataset.frame = 'waiting';
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      box.dataset.frame = 'late';
    }, START_LIMIT);
    frame.src = frame.dataset.src ?? '';
  };

  listen({
    target: window,
    source: () => frame.contentWindow,
    origin,
    parse: parseFrameMessage,
    onMessage(message) {
      // The tool says something as soon as it is there. Whatever it says, it has started.
      clearTimeout(timer);
      box.dataset.frame = 'ready';
      kept ??= import('../lib/kept-tools.ts');
      // Zero stands for the empty tool, whose height the page knows from the design tokens.
      if (message.type === 'height') {
        delete box.dataset.fills;
        frame.style.height = message.height === 0 ? '' : `${String(message.height)}px`;
      } else if (message.type === 'fill') {
        frame.style.height = '';
        // The styles give it the height of the window. All of the tool is then in view.
        box.dataset.fills = '';
        box.scrollIntoView({ block: 'start', behavior: 'instant' });
      } else if (message.type === 'open') {
        // Only a tool that this page names itself can follow.
        const onward = JSON.parse(frame.dataset.onward ?? '{}') as Record<string, string>;
        const path = Object.hasOwn(onward, message.tool) ? onward[message.tool] : undefined;
        if (path !== undefined) void showPage(path).then(setUpIntro);
      } else {
        frame.dataset.status = message.status;
        if (message.status === 'done') void remember(frame.dataset.tool);
        // Looked up each time, since going on with another tool replaces it.
        const damaged = document.querySelector<HTMLElement>('[data-damaged]');
        if (damaged) damaged.hidden = !(message.status === 'error' && message.code === 'corrupt');
      }
    },
  });

  /** A size of a table on the page for ID photos: only the ids of a country and a document. */
  const choose = (href: string) => {
    const [, country, document] = photoLink.exec(href) ?? [];
    if (frame.contentWindow === null || country === undefined || document === undefined) return;
    send(frame.contentWindow, origin, { type: 'choose', country, document });
  };
  document.addEventListener('click', (event) => {
    const link =
      event.target instanceof Element ? event.target.closest('a[data-photo-link]') : undefined;
    // Someone who wants it in another tab gets it there, from the address.
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    choose(link.getAttribute('href') ?? '');
    box.scrollIntoView({ block: 'start' });
    box.focus({ preventScroll: true });
  });

  frame.addEventListener('load', () => {
    const { locale, tool, variant } = frame.dataset;
    if (frame.contentWindow === null || locale === undefined || tool === undefined) return;
    send(frame.contentWindow, origin, {
      type: 'init',
      locale,
      tool,
      ...(variant === undefined ? {} : { variant }),
      // Asks for measurements, for tests on real phones. Not in builds for production.
      ...(__DIAGNOSTICS__ && new URLSearchParams(location.search).get('perf') === '1'
        ? { perf: true as const }
        : {}),
    });
    choose(location.hash);
  });

  recovery?.addEventListener('submit', (event) => {
    event.preventDefault();
    start();
    // The button is gone now. Not the frame itself: Firefox drops the focus when a frame reloads.
    box.focus();
  });
  // Started here and not in the HTML, so that the frame cannot finish loading before we listen.
  start();
}

/** The rest of the introduction on a narrow screen. */
function setUpIntro(): void {
  const intro = document.querySelector<HTMLElement>('[data-intro]');
  const more = intro?.querySelector('button');
  if (!intro || !more) return;
  const text = intro.querySelector('p');
  const measure = () => {
    if (text === null || 'open' in intro.dataset) return;
    // Opened for a moment that nobody sees: not every browser counts the lines that are cut off.
    const shown = text.clientHeight;
    intro.toggleAttribute('data-open', true);
    const isAll = text.clientHeight <= shown;
    intro.toggleAttribute('data-open', false);
    intro.toggleAttribute('data-fits', isAll);
  };
  new ResizeObserver(measure).observe(intro);
  more.addEventListener('click', () => {
    const isOpen = intro.toggleAttribute('data-open');
    more.setAttribute('aria-expanded', String(isOpen));
  });
}
setUpIntro();
