import { listen, parseFrameMessage, send } from '@pdf-tools/frame-protocol';
import type { Locale } from '@pdf-tools/i18n';
import { photoLink } from '../lib/photo-link.ts';
import { showPage } from './show-page.ts';
import { ToolWindow } from './tool-window.ts';

/** How long the tool may take to say that it is there. The same time is in "global.css". */
const START_LIMIT = 10_000;

/** In the address of a tool: "#350kb". Only a number and its unit ever reach the tool. */
const ASKED_SIZE = /^#[1-9]\d{0,5}[km]b$/;

const box = document.querySelector<HTMLElement>('#tool-frame');
const frame = box?.querySelector('iframe');
const recovery = box?.querySelector('form');

/** The language may change with the tool, so it is looked up each time. */
const failureWords = () => __FAILURE_WORDS__[frame?.dataset.locale as Locale];

/** Empty, the message is read out once it is written. */
function sayNotStarted(isLate: boolean): void {
  const { notStarted = '', retry = '' } = failureWords() ?? {};
  const [message, button] = [recovery?.querySelector('p'), recovery?.querySelector('button')];
  if (message) message.textContent = isLate ? notStarted : '';
  if (button) button.textContent = retry;
}

/** Writes the sentence about a damaged file around the link to the tool that repairs it. */
function sayDamaged(damaged: HTMLElement): void {
  const [before = '', after = ''] = failureWords()?.tryRepair.split('{page}') ?? [];
  const link = damaged.querySelector('a');
  if (link) damaged.replaceChildren(before, link, after);
}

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

  const whole = new ToolWindow(box, () => {
    if (frame.contentWindow !== null) send(frame.contentWindow, origin, { type: 'back' });
  });
  let isLost = ToolWindow.takeLost();
  /** Until the page of the next tool is there. It must not take the window before that: see "window" below. */
  let moving = Promise.resolve();
  let wantsWindow = false;

  /** Loads the tool, for the first time or again. */
  const start = () => {
    void whole.leave();
    box.dataset.frame = 'waiting';
    sayNotStarted(false);
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      box.dataset.frame = 'late';
      sayNotStarted(true);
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
      if (message.type === 'window') {
        delete box.dataset.fills;
        frame.style.height = '';
        // What is covered would be replaced, and the ways back would stand in the wrong order.
        wantsWindow = true;
        void moving.then(() => {
          if (wantsWindow) whole.enter();
        });
      } else if (message.type === 'release') {
        box.dispatchEvent(new Event('release'));
      } else if (message.type === 'height') {
        wantsWindow = false;
        void whole.leave();
        delete box.dataset.fills;
        frame.style.height = message.height === 0 ? '' : `${String(message.height)}px`;
      } else if (message.type === 'fill') {
        wantsWindow = false;
        void whole.leave();
        frame.style.height = '';
        // The styles give it the height of the window. All of the tool is then in view.
        box.dataset.fills = '';
        box.scrollIntoView({ block: 'start', behavior: 'instant' });
      } else if (message.type === 'open') {
        // Only a tool that this page names itself can follow.
        const onward = JSON.parse(frame.dataset.onward ?? '{}') as Record<string, string>;
        const path = Object.hasOwn(onward, message.tool) ? onward[message.tool] : undefined;
        wantsWindow = false;
        box.dispatchEvent(new Event('release'));
        if (path !== undefined)
          moving = whole
            .leave()
            .then(() => showPage(path))
            .then(setUpIntro);
      } else if (message.type === 'home') {
        location.assign(`/${frame.dataset.locale ?? ''}/`);
      } else {
        frame.dataset.status = message.status;
        if (message.status === 'done') void remember(frame.dataset.tool);
        // Looked up each time, since going on with another tool replaces it.
        const damaged = document.querySelector<HTMLElement>('[data-damaged]');
        if (damaged) {
          damaged.hidden = !(message.status === 'error' && message.code === 'corrupt');
          if (!damaged.hidden) sayDamaged(damaged);
        }
      }
    },
  });

  /** What a link of the page of sizes asks for: only the ids of a country and a document. */
  const choose = (fragment: string) => {
    const [, country, document] = photoLink.exec(fragment) ?? [];
    if (frame.contentWindow === null || country === undefined || document === undefined) return;
    send(frame.contentWindow, origin, { type: 'choose', country, document });
  };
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
      ...(isLost ? { lost: true as const } : {}),
      // From the search of the home page, where no page has exactly this size.
      ...(ASKED_SIZE.test(location.hash) ? { size: location.hash.slice(1) } : {}),
    });
    isLost = false;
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
