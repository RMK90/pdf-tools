import { expect, test, vi } from 'vitest';
import { scheduleWarmUp, type WarmUpPage } from './warm-up.ts';

function fakePage(connection?: { saveData?: boolean; effectiveType?: string }) {
  const target = new EventTarget();
  let onVisible: () => void = () => undefined;
  let onIdle: () => void = () => undefined;
  const page: WarmUpPage = {
    target,
    connection,
    whenVisible: (then) => {
      onVisible = then;
    },
    whenIdle: (then) => {
      onIdle = then;
    },
  };
  return {
    page,
    show: () => {
      onVisible();
    },
    rest: () => {
      onIdle();
    },
    touch: (type: string) => target.dispatchEvent(new Event(type)),
  };
}

test('loads the engine once the frame is in view and the page is idle', () => {
  const warm = vi.fn();
  const { page, show, rest } = fakePage();
  scheduleWarmUp(page, warm);
  rest();
  expect(warm).not.toHaveBeenCalled();
  show();
  expect(warm).not.toHaveBeenCalled();
  rest();
  expect(warm).toHaveBeenCalledTimes(1);
});

test.each([[{ saveData: true }], [{ effectiveType: '2g' }], [{ effectiveType: 'slow-2g' }]])(
  'with %j, waits until the person uses the tool',
  (connection) => {
    const warm = vi.fn();
    const { page, show, rest, touch } = fakePage(connection);
    scheduleWarmUp(page, warm);
    show();
    rest();
    expect(warm).not.toHaveBeenCalled();
    touch('pointerdown');
    expect(warm).toHaveBeenCalledTimes(1);
  },
);

test.each(['pointerdown', 'keydown', 'dragenter'])(
  'starts at once on %s, and only once',
  (type) => {
    const warm = vi.fn();
    const { page, show, rest, touch } = fakePage({ effectiveType: '4g' });
    scheduleWarmUp(page, warm);
    touch(type);
    touch(type);
    show();
    rest();
    expect(warm).toHaveBeenCalledTimes(1);
  },
);
