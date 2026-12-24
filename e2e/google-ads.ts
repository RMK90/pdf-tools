import type { BrowserContext, Request } from '@playwright/test';
import { isInjectedLocally } from './no-network.ts';

/**
 * Stands in for Google in tests of builds with ads: answers for its addresses in the browser, so
 * that Google itself is never asked. It fills every unit with a frame of another site, as AdSense
 * does, keeps asking for things while the page is open, and has the part of the consent message that
 * our page talks to.
 */
const AD = 'https://googleads.g.doubleclick.net/pagead/ads';
const NOISE = 'https://ep1.adtrafficquality.google/noise';
const LOADER = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

const loader = (hasChoice: boolean) => `(() => {
  const fill = () => {
    const unit = document.querySelector('ins.adsbygoogle:not([data-adsbygoogle-status])');
    if (!unit) throw new Error('No unit is waiting');
    unit.dataset.adsbygoogleStatus = 'done';
    const frame = document.createElement('iframe');
    frame.title = 'Advertisement';
    frame.width = parseInt(unit.style.width);
    frame.height = parseInt(unit.style.height);
    frame.style.border = '0';
    frame.src = '${AD}?slotname=' + unit.dataset.adSlot;
    unit.append(frame);
  };
  const waiting = window.adsbygoogle ?? [];
  window.adsbygoogle = { loaded: true, push: fill };
  waiting.forEach(fill);
  // Google uses eval, which the policy has to allow.
  eval('window.evalWorks = true');
  setInterval(() => fetch('${NOISE}?page').catch(() => {}), 50);

  window.__tcfapi = (command, version, listener) => {
    listener({ gdprApplies: ${String(hasChoice)}, eventStatus: 'tcloaded' }, true);
  };
  const queue = window.googlefc?.callbackQueue ?? [];
  window.googlefc = {
    callbackQueue: { push: (item) => item.CONSENT_API_READY?.() },
    showRevocationMessage: () => {
      const message = document.createElement('dialog');
      message.textContent = 'Stand-in for the message of Google';
      document.body.append(message);
      message.showModal();
    },
  };
  queue.forEach((item) => window.googlefc.callbackQueue.push(item));
})()`;

const creative = `<!doctype html><html lang="en"><title>Ad</title><body style="margin:0;background:orange">Test
<script>setInterval(() => fetch('${NOISE}?ad').catch(() => {}), 50)</script>`;

export interface StandIn {
  /** Everything that was asked of Google, in order. */
  readonly asked: Request[];
  /** What was asked of anyone else. Always empty when all is well. */
  readonly others: string[];
}

export async function standInForGoogle(
  context: BrowserContext,
  { hasChoice = false } = {},
): Promise<StandIn> {
  const seen: StandIn = { asked: [], others: [] };
  // Counted here and not in the route: Firefox reports what it asks for while offline, but routes none of it.
  context.on('request', (request) => {
    if (isAskedOfGoogle(request.url())) seen.asked.push(request);
  });
  await context.route(
    ({ protocol, hostname }) => protocol.startsWith('http') && hostname !== 'localhost',
    async (route) => {
      const url = route.request().url();
      if (isInjectedLocally(url)) {
        await route.continue();
        return;
      }
      const headers = { 'access-control-allow-origin': '*' };
      if (url.startsWith(`${LOADER}?`)) {
        await route.fulfill({ headers, contentType: 'text/javascript', body: loader(hasChoice) });
      } else if (url.startsWith(`${AD}?`)) {
        await route.fulfill({ contentType: 'text/html', body: creative });
      } else if (url.startsWith(`${NOISE}?`)) {
        await route.fulfill({ headers, contentType: 'text/plain', body: '' });
      } else {
        seen.others.push(url);
        await route.abort();
      }
    },
  );
  return seen;
}

/** Only the addresses that the stand-in itself uses. Nothing in the tool knows them. */
export const isAskedOfGoogle = (url: string) =>
  [LOADER, AD, NOISE].some((address) => url.startsWith(`${address}?`));
