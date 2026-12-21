import { listen, parseShellMessage, send, stepHeight } from '@pdf-tools/frame-protocol';
import { createTranslator, isLocale, locales } from '@pdf-tools/i18n';
import { mountMerge } from './merge.ts';

let mounted = false;

listen({
  target: window,
  source: () => window.parent,
  origin: __SHELL_ORIGIN__,
  parse: parseShellMessage,
  onMessage({ locale, tool }) {
    // Once a tool is in use, a script on the shell page must not be able to reset it.
    if (mounted || !isLocale(locale) || tool !== 'placeholder') return;
    mounted = true;

    const t = createTranslator(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locales[locale].dir;
    document.title = t('merge.start');
    mountMerge(document.body, t, (status) => {
      send(window.parent, __SHELL_ORIGIN__, status);
    });
    reportHeight();
  },
});

function reportHeight(): void {
  let last = 0;
  new ResizeObserver(() => {
    const height = stepHeight(document.documentElement.getBoundingClientRect().height);
    if (height === last) return;
    last = height;
    send(window.parent, __SHELL_ORIGIN__, { type: 'height', height });
  }).observe(document.documentElement);
}
