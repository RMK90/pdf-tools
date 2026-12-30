import type { ZipAnswer, ZipRequest } from './messages.ts';
import { answerZip } from './work.ts';

/** The types of this app are those of a page, which has no name for what a worker runs in. */
declare const self: {
  addEventListener(type: 'message', listener: (event: MessageEvent<ZipRequest>) => void): void;
  postMessage(message: ZipAnswer): void;
};

/** Often enough to be seen, and not for each of thousands of files. */
const EVERY = 100;

self.addEventListener('message', ({ data }) => {
  let last = performance.now();
  void answerZip(data, (share) => {
    if (performance.now() - last < EVERY) return;
    last = performance.now();
    self.postMessage({ share });
  }).then((answer) => {
    self.postMessage(answer);
  });
});
