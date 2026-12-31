import { vi } from 'vitest';
import { NEVER_COMES } from './limits.ts';

/** Vitest gives up on "vi.waitFor" after a second, and has no setting for it. */
const { waitFor } = vi;
vi.waitFor = (callback, options) =>
  waitFor(callback, {
    timeout: NEVER_COMES,
    ...(typeof options === 'number' ? { timeout: options } : options),
  });
