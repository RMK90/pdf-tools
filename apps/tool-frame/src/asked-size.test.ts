import { frameTools, tools } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { askedSize } from './asked-size.ts';

const tool = (id: string) => {
  const found = frameTools(tools, ['en']).find((one) => one.id === id);
  if (found === undefined) throw new Error(`No tool "${id}"`);
  return found;
};

test('a size from the search becomes the options of the tool', () => {
  expect(askedSize('350kb', tool('compress-to-size'))).toEqual({ target: 350, unit: 'kb' });
  expect(askedSize('3mb', tool('compress-to-size'))).toEqual({ target: 3, unit: 'mb' });
  expect(askedSize('350kb', tool('resize-image'))).toEqual({ kilobytes: 350 });
  expect(askedSize('3mb', tool('resize-image'))).toEqual({ kilobytes: 3000 });
});

test('a tool without such an option, or with a lower limit, ignores it', () => {
  expect(askedSize('350kb', tool('merge'))).toBeUndefined();
  expect(askedSize('90mb', tool('resize-image'))).toBeUndefined();
  expect(askedSize('0kb', tool('compress-to-size'))).toBeUndefined();
  expect(askedSize(undefined, tool('compress-to-size'))).toBeUndefined();
  expect(askedSize('<b>', tool('compress-to-size'))).toBeUndefined();
});
