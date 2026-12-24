import type { Locator } from '@playwright/test';

/** Scrolls to something in the tool frame and waits until the frame has been drawn there. */
export async function draw(target: Locator): Promise<void> {
  // Scrolls to it like a click does. "scrollIntoViewIfNeeded" first waits for the frame to draw, and
  // WebKit draws no frame that is out of view.
  await target.hover();
  await target.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }),
  );
}
