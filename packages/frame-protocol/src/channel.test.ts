import { expect, test, vi } from 'vitest';
import { listen, parseFrameMessage, send, stepHeight, HEIGHT_STEP } from './index.ts';

const peer = { postMessage: vi.fn() };
const origin = 'https://tool.example';

/** Stands in for a window: delivers an event with a chosen sender and origin. */
function setUp() {
  const target = new EventTarget();
  const received: unknown[] = [];
  const stop = listen({
    target,
    source: () => peer,
    origin,
    parse: parseFrameMessage,
    onMessage: (message) => received.push(message),
  });
  const deliver = (event: { data: unknown; origin?: string; source?: unknown }) =>
    target.dispatchEvent(Object.assign(new Event('message'), { origin, source: peer }, event));
  return { received, deliver, stop };
}

test('delivers a valid message from the expected window and origin', () => {
  const { received, deliver } = setUp();
  deliver({ data: { type: 'status', status: 'done' } });
  expect(received).toEqual([{ type: 'status', status: 'done' }]);
});

test.each([
  ['another origin', { origin: 'https://ads.example' }],
  ['an origin that only starts the same', { origin: `${origin}.evil.example` }],
  ['an opaque origin', { origin: 'null' }],
  ['another window', { source: { postMessage: vi.fn() } }],
  ['no window', { source: null }],
])('ignores a valid message from %s', (_name, sender) => {
  const { received, deliver } = setUp();
  deliver({ data: { type: 'status', status: 'done' }, ...sender });
  expect(received).toEqual([]);
});

test('ignores an unknown message from the right window', () => {
  const { received, deliver } = setUp();
  deliver({ data: { type: 'file', name: 'a.pdf' } });
  expect(received).toEqual([]);
});

test('stops listening', () => {
  const { received, deliver, stop } = setUp();
  stop();
  deliver({ data: { type: 'status', status: 'done' } });
  expect(received).toEqual([]);
});

test('sends to one exact origin', () => {
  send(peer, origin, { type: 'status', status: 'idle' });
  expect(peer.postMessage).toHaveBeenCalledExactlyOnceWith(
    { type: 'status', status: 'idle' },
    origin,
  );
});

test('rounds a height up to the next step', () => {
  expect(stepHeight(1)).toBe(HEIGHT_STEP);
  expect(stepHeight(HEIGHT_STEP)).toBe(HEIGHT_STEP);
  expect(stepHeight(HEIGHT_STEP + 0.5)).toBe(2 * HEIGHT_STEP);
  expect(parseFrameMessage({ type: 'height', height: stepHeight(1e9) })).toBeDefined();
});
