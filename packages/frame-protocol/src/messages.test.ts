import { describe, expect, test } from 'vitest';
import { HEIGHT_STEP, parseFrameMessage, parseShellMessage } from './index.ts';

describe('messages from the shell to the frame', () => {
  test.each([
    { type: 'init', locale: 'en', tool: 'merge' },
    { type: 'init', locale: 'ar', tool: 'compress-to-size', variant: '200-kb' },
    { type: 'init', locale: 'en', tool: 'merge', perf: true },
    { type: 'init', locale: 'en', tool: 'edit-pdf', lost: true },
    { type: 'init', locale: 'en', tool: 'compress-to-size', size: '350kb' },
    { type: 'init', locale: 'en', tool: 'compress-to-size', variant: '200-kb', perf: true },
    { type: 'choose', country: 'US', document: 'green-card' },
    { type: 'back' },
  ])('accepts %j', (message) => {
    expect(parseShellMessage(message)).toEqual(message);
  });

  test.each([
    ['no message', undefined],
    ['null', null],
    ['text', 'init'],
    ['an array', ['init']],
    ['an unknown type', { type: 'open', locale: 'en', tool: 'merge' }],
    ['a missing field', { type: 'init', locale: 'en' }],
    ['an extra field', { type: 'init', locale: 'en', tool: 'merge', file: 'a.pdf' }],
    ['an undefined variant', { type: 'init', locale: 'en', tool: 'merge', variant: undefined }],
    [
      'a wish for measurements that is not true',
      { type: 'init', locale: 'en', tool: 'merge', perf: 'yes' },
    ],
    [
      'an undefined wish for measurements',
      { type: 'init', locale: 'en', tool: 'merge', perf: undefined },
    ],
    ['a lost file with its name', { type: 'init', locale: 'en', tool: 'merge', lost: 'a.pdf' }],
    ['a size that is none', { type: 'init', locale: 'en', tool: 'merge', size: '350 kb of a.pdf' }],
    ['a size of nothing', { type: 'init', locale: 'en', tool: 'merge', size: '0kb' }],
    ['an id that is not a plain identifier', { type: 'init', locale: 'en', tool: '../merge' }],
    ['a very long id', { type: 'init', locale: 'en', tool: 'a'.repeat(65) }],
    ['a value of the wrong type', { type: 'init', locale: 1, tool: 'merge' }],
    ['a message of the other direction', { type: 'status', status: 'idle' }],
    ['a choice without a document', { type: 'choose', country: 'US' }],
    ['a choice with more', { type: 'choose', country: 'US', document: 'visa', file: 'a.jpg' }],
    ['a way back that says more', { type: 'back', saves: true }],
    ['a country that is no identifier', { type: 'choose', country: 'U S', document: 'visa' }],
  ])('rejects %s', (_name, message) => {
    expect(parseShellMessage(message)).toBeUndefined();
  });
});

describe('messages from the frame to the shell', () => {
  test.each([
    { type: 'height', height: 0 },
    { type: 'height', height: 5 * HEIGHT_STEP },
    // About 1,500 files on a phone.
    { type: 'height', height: 1000 * HEIGHT_STEP },
    { type: 'fill' },
    { type: 'window' },
    { type: 'home' },
    { type: 'release' },
    { type: 'open', tool: 'compress-to-size' },
    { type: 'status', status: 'idle' },
    { type: 'status', status: 'working' },
    { type: 'status', status: 'done' },
    { type: 'status', status: 'error', code: 'too-large' },
  ])('accepts %j', (message) => {
    expect(parseFrameMessage(message)).toEqual(message);
  });

  test.each([
    ['an unknown type', { type: 'result', bytes: new Uint8Array(1) }],
    ['an unknown status', { type: 'status', status: 'merged a.pdf' }],
    ['an unknown error code', { type: 'status', status: 'error', code: 'a.pdf is damaged' }],
    ['an error without a code', { type: 'status', status: 'error' }],
    ['a code without an error', { type: 'status', status: 'done', code: 'too-large' }],
    ['a page count', { type: 'status', status: 'done', pages: 3 }],
    ['a file name', { type: 'height', height: HEIGHT_STEP, name: 'a.pdf' }],
    ['an exact height, which could reveal a count', { type: 'height', height: HEIGHT_STEP + 1 }],
    ['a negative height', { type: 'height', height: -HEIGHT_STEP }],
    ['a huge height', { type: 'height', height: 10_000 * HEIGHT_STEP }],
    ['the next tool with something about the file', { type: 'open', tool: 'merge', name: 'a.pdf' }],
    ['an address in place of a tool', { type: 'open', tool: '//example.org' }],
    ['why the tool fills the window', { type: 'fill', pages: 3 }],
    ['why the tool covers the window', { type: 'window', name: 'a.pdf' }],
    ['what was let go', { type: 'release', files: 1 }],
    ['an address in place of the home page', { type: 'home', to: '//example.org' }],
    ['a height that is not a number', { type: 'height', height: String(HEIGHT_STEP) }],
    ['a message of the other direction', { type: 'init', locale: 'en', tool: 'merge' }],
  ])('rejects %s', (_name, message) => {
    expect(parseFrameMessage(message)).toBeUndefined();
  });

  test('rejects fields that are hidden from normal listing', () => {
    const symbol = { type: 'status', status: 'done', [Symbol('name')]: 'a.pdf' };
    const hidden = Object.defineProperty({ type: 'status', status: 'done' }, 'name', {
      value: 'a.pdf',
    });
    expect(parseFrameMessage(symbol)).toBeUndefined();
    expect(parseFrameMessage(hidden)).toBeUndefined();
  });
});
