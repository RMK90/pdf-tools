import { PAGE_EVENT } from './show-page.ts';
import { isCovered, WINDOW_EVENT } from './tool-window.ts';

/**
 * Google AdSense on a page of the shell (D-102 to D-105). In builds with ads only. Loads the one
 * script of Google that the site admits, after the page is drawn, and puts an ad unit into each
 * reserved place that is shown. Knows nothing about the tool, and tells Google nothing about it.
 */
const LOADER = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

interface Consent {
  readonly gdprApplies?: boolean;
}
/** What Google's script reads from the window, and puts there. */
interface GoogleWindow {
  adsbygoogle?: { push: (unit: object) => unknown };
  googlefc?: {
    callbackQueue?: { push: (item: object) => unknown };
    showRevocationMessage?: () => void;
  };
  __tcfapi?: (
    command: 'addEventListener',
    version: number,
    listener: (consent: Consent | null, isSuccess: boolean) => void,
  ) => void;
}
const google = window as unknown as GoogleWindow;
const { publisher, isTest } = __ADS__;

/**
 * The size is that of the place, so nothing on the page moves. A place that is hidden on this kind
 * of screen gets no unit: Google forbids hidden ones.
 */
function fill(space: HTMLElement): void {
  // A file is open over the page. What changed meanwhile is looked at when it is closed.
  if (isCovered()) return;
  const { offsetWidth: width, offsetHeight: height } = space;
  const size = `${String(width)}x${String(height)}`;
  const { adUnit, filled } = space.dataset;
  if (adUnit === undefined || filled === size) return;
  if (filled !== undefined) {
    // The window went over to another kind of screen. An ad of the old size would be cut off, and
    // asking for another one without the reader doing anything is not allowed.
    space.replaceChildren();
    return;
  }
  if (width === 0 || height === 0) return;
  space.dataset.filled = size;
  const unit = document.createElement('ins');
  unit.className = 'adsbygoogle';
  unit.style.cssText = `display:inline-block;width:${String(width)}px;height:${String(height)}px`;
  unit.dataset.adClient = `ca-${publisher}`;
  unit.dataset.adSlot = adUnit;
  if (isTest) unit.dataset.adtest = 'on';
  space.append(unit);
  (google.adsbygoogle ??= [] as object[]).push({});
}

/**
 * Google asks visitors in the EEA, the UK and Switzerland for their consent. Only they have a choice
 * to change later, so only they see the button for it.
 */
function offerChoice(button: HTMLElement): void {
  const consent = (google.googlefc ??= {});
  (consent.callbackQueue ??= [] as object[]).push({
    CONSENT_API_READY: () => {
      // Version 0 stands for the latest one.
      google.__tcfapi?.('addEventListener', 0, (state, isSuccess) => {
        button.hidden = !(isSuccess && state?.gdprApplies === true);
      });
    },
  });
  button.addEventListener('click', () => {
    google.googlefc?.showRevocationMessage?.();
  });
}

function start(): void {
  const button = document.querySelector<HTMLElement>('[data-privacy-settings]');
  if (button) offerChoice(button);

  const watch = new ResizeObserver((changes) => {
    for (const { target } of changes) fill(target as HTMLElement);
  });
  const spaces = () => document.querySelectorAll<HTMLElement>('[data-ad-space]');
  const watchAll = () => {
    for (const space of spaces()) watch.observe(space);
  };
  watchAll();
  // The card of the home page led to a tool, whose page has places of its own.
  document.addEventListener(PAGE_EVENT, () => {
    watch.disconnect();
    watchAll();
  });
  document.addEventListener(WINDOW_EVENT, () => {
    for (const space of spaces()) fill(space);
  });

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `${LOADER}?client=ca-${publisher}`;
  document.head.append(script);
}

/** After the page is loaded and drawn, so that ads delay neither its text nor the tool. */
const startWhenDrawn = () => requestAnimationFrame(() => setTimeout(start));
if (document.readyState === 'complete') startWhenDrawn();
else window.addEventListener('load', startWhenDrawn, { once: true });
