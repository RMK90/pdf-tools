import type { Frame } from '@playwright/test';

/** With the keyboard alone: Enter on the page puts something where there is room in view. */
export const putOnPage = (frame: Frame): Promise<void> =>
  frame.locator('.stage-scroller').press('Enter');
