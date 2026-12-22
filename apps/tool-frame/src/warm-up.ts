/** What the browser says about the connection. Not known everywhere. */
interface Connection {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

export interface WarmUpPage {
  /** Receives everything people do in the tool. */
  readonly target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  readonly connection: Connection | undefined;
  /** Calls back once the tool can be seen. */
  readonly whenVisible: (then: () => void) => void;
  /** Calls back once the page has nothing to do. */
  readonly whenIdle: (then: () => void) => void;
}

/** Going for the button, by pointer or keyboard, or dragging a file over the tool. */
const INTENTS = ['pointerdown', 'keydown', 'dragenter'] as const;

/**
 * Loads the engine before the first file needs it: once the tool is in view and the page is idle,
 * or as soon as the person does anything in the tool. People who save data, or have a very slow
 * connection, only load it by using the tool.
 */
export function scheduleWarmUp(page: WarmUpPage, warmUp: () => void): void {
  const { target, connection } = page;
  let isDone = false;
  const start = () => {
    if (isDone) return;
    isDone = true;
    for (const type of INTENTS) target.removeEventListener(type, start);
    warmUp();
  };
  for (const type of INTENTS) target.addEventListener(type, start);

  const isCostly =
    connection?.saveData === true || /(^|-)2g$/.test(connection?.effectiveType ?? '');
  if (isCostly) return;
  page.whenVisible(() => {
    page.whenIdle(start);
  });
}

/** The real page of the frame. */
export function warmUpPage(tool: Element): WarmUpPage {
  return {
    target: document,
    connection: (navigator as { connection?: Connection }).connection,
    whenVisible: (then) => {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        then();
      });
      observer.observe(tool);
    },
    whenIdle: (then) => {
      // Missing in older Safari, where a short wait lets the page finish drawing.
      if (typeof requestIdleCallback === 'function') requestIdleCallback(then, { timeout: 2000 });
      else setTimeout(then, 200);
    },
  };
}
