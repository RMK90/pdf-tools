import type { ScanLanguageState } from '@pdf-tools/ui';
import { describe, expect, test, vi } from 'vitest';
import { ReadScans } from './word.ts';

function languages() {
  const listeners = new Set<(state: ScanLanguageState) => void>();
  const its = {
    state: { own: 'en', second: undefined, status: 'waiting' } as ScanLanguageState,
    subscribe: (listener: (state: ScanLanguageState) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    ready: vi.fn(() => {
      if (its.state.status === 'waiting') become('loading');
      return Promise.resolve();
    }),
    again: vi.fn(() => {
      if (its.state.status === 'failed') become('loading');
    }),
  };
  const become = (status: ScanLanguageState['status']) => {
    its.state = { ...its.state, status };
    for (const listener of listeners) listener(its.state);
  };
  return { its, become };
}

/** Whether it is done by now. */
async function isDone(promise: Promise<void>) {
  const waiting = Symbol('waiting');
  await Promise.resolve();
  return (await Promise.race([promise, Promise.resolve(waiting)])) !== waiting;
}

describe('the choice to read a scan', () => {
  test('loads nothing until it is made, and then the language', async () => {
    const { its, become } = languages();
    const choice = new ReadScans(its, false);
    expect(choice.isOn).toBe(false);
    expect(await isDone(choice.settled())).toBe(true);
    expect(its.ready).not.toHaveBeenCalled();

    const heard = vi.fn();
    choice.subscribe(heard);
    choice.turn(true);
    expect(heard).toHaveBeenCalledWith(true);
    expect(its.state.status).toBe('loading');
    const settled = choice.settled();
    expect(await isDone(settled)).toBe(false);
    become('ready');
    expect(await isDone(settled)).toBe(true);
  });

  test('a file waits for what is still on its way, also after a change of mind', async () => {
    const { its, become } = languages();
    const choice = new ReadScans(its, false);
    choice.turn(true);
    choice.turn(false);
    const settled = choice.settled();
    expect(await isDone(settled)).toBe(false);
    become('failed');
    expect(await isDone(settled)).toBe(true);
  });

  test('a language that did not come holds nobody up who does not want it any more', async () => {
    const { its, become } = languages();
    const choice = new ReadScans(its, false);
    choice.turn(true);
    become('failed');
    const settled = choice.settled();
    expect(await isDone(settled)).toBe(false);
    choice.turn(false);
    expect(await isDone(settled)).toBe(true);
    choice.turn(true);
    expect(its.state.status).toBe('loading');
  });

  test('on the page for scans there is nothing to choose', () => {
    const { its } = languages();
    const choice = new ReadScans(its, true);
    choice.turn(false);
    expect(choice.isOn).toBe(true);
    void choice.settled();
    expect(its.ready).toHaveBeenCalled();
  });
});
