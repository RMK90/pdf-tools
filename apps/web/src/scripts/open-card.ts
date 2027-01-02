/**
 * The ways into the card "Open a file" from anywhere on the home page. This page must never hold a file, so it does
 * not take one: it only sees THAT files are held over the window or that somebody is about to paste, and then the
 * tool frame gets the window or the focus (docs/tools/open-file.md). Nothing here may read "dataTransfer.files",
 * "clipboardData" or an entry of them; "e2e/open-file.spec.ts" checks that no file arrives here.
 */
import { preparePage } from './show-page.ts';

const box = document.querySelector<HTMLElement>('[data-open-card]');
const frame = box?.querySelector('iframe');

if (box && frame) {
  /** Not once a tool has taken the place of the card, and not before the frame listens. */
  const isCard = () => frame.dataset.tool === 'open-file';
  const isReady = () => isCard() && box.dataset.frame === 'ready';

  const hold = (event: DragEvent) => {
    if (!isCard() || event.dataTransfer?.types.includes('Files') !== true) return;
    // Or the browser would open a file that is let go here in place of this page.
    event.preventDefault();
    event.dataTransfer.dropEffect = 'none';
    // The frame lies over the whole window now, so what is let go lands in it.
    if (isReady()) box.dataset.over = '';
  };
  for (const type of ['dragenter', 'dragover', 'drop'] as const) addEventListener(type, hold);

  /**
   * The page of the editor is asked for once this one has nothing left to do, and not when somebody has chosen a
   * file: then it would tell the server of a PDF with text. What is asked for later is the page of a tool that
   * somebody chose, as with any link. Who saves data gets it by reaching for the card.
   */
  const onward = JSON.parse(frame.dataset.onward ?? '{}') as Readonly<Record<string, string>>;
  const reach = () => {
    const path = onward['edit-pdf'];
    if (isCard() && path !== undefined) void preparePage(path).catch(() => undefined);
  };
  for (const type of ['pointerenter', 'focusin'] as const)
    box.addEventListener(type, reach, { once: true });
  addEventListener('dragenter', reach, { once: true });
  const { connection } = navigator as { connection?: { readonly saveData?: boolean } };
  const whenIdle = () => {
    // Missing in older Safari.
    if (typeof requestIdleCallback === 'function') requestIdleCallback(reach, { timeout: 2000 });
    else setTimeout(reach, 500);
  };
  if (connection?.saveData !== true) {
    if (document.readyState === 'complete') whenIdle();
    else addEventListener('load', whenIdle, { once: true });
  }

  /**
   * A paste goes to where the focus is, and would end here. So the frame gets the focus as soon as Ctrl or Cmd
   * goes down, and gives it back when the key comes up. Not where somebody types or has chosen text to copy, and not
   * for those who go through the page by keyboard: screen readers use these keys, and the focus must not wander.
   */
  let isByKeyboard = false;
  let isLent = false;
  addEventListener('pointerdown', () => (isByKeyboard = false), true);
  addEventListener('keydown', (event) => {
    if (event.key !== 'Control' && event.key !== 'Meta') {
      if (!event.ctrlKey && !event.metaKey) isByKeyboard = true;
      return;
    }
    const own = document.activeElement;
    const isNowhere = own === null || own === document.body || own.id === 'main' || own === box;
    const hasChosen = getSelection()?.isCollapsed === false;
    if (event.repeat || isByKeyboard || !isNowhere || hasChosen || !isReady()) return;
    isLent = true;
    reach();
    frame.focus({ preventScroll: true });
  });

  // Said by "tool-frame.ts" when the frame is done with the window or the focus, whether it has a file or not.
  box.addEventListener('release', () => {
    delete box.dataset.over;
    if (!isLent) return;
    isLent = false;
    if (document.activeElement === frame) {
      frame.blur();
      window.focus();
    }
  });
}
