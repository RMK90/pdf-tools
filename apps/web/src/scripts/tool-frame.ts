import { listen, parseFrameMessage, send } from '@pdf-tools/frame-protocol';

const frame = document.querySelector<HTMLIFrameElement>('#tool-frame iframe');
const { src, locale, tool, variant } = frame?.dataset ?? {};

if (frame && src !== undefined && locale !== undefined && tool !== undefined) {
  const { origin } = new URL(src);

  listen({
    target: window,
    source: () => frame.contentWindow,
    origin,
    parse: parseFrameMessage,
    onMessage(message) {
      // Zero stands for the empty tool, whose height the page knows from the design tokens.
      if (message.type === 'height') {
        frame.style.height = message.height === 0 ? '' : `${String(message.height)}px`;
      } else frame.dataset.status = message.status;
    },
  });

  frame.addEventListener('load', () => {
    if (frame.contentWindow === null) return;
    send(frame.contentWindow, origin, {
      type: 'init',
      locale,
      tool,
      ...(variant === undefined ? {} : { variant }),
    });
  });
  // Set here and not in the HTML, so that the frame cannot finish loading before we listen.
  frame.src = src;
}
