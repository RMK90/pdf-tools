import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { locales, type Locale } from '@pdf-tools/i18n/words';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Recogniser } from '../recognise/index.ts';
import { tesseractCodes } from '../recognise/languages.ts';
import { languageBytes, ScanLanguages } from './languages.ts';

const all = Object.keys(locales) as Locale[];

test('the sizes that people read are those of the files', () => {
  const from = createRequire(new URL('../../package.json', import.meta.url));
  for (const locale of all) {
    const code = tesseractCodes[locale];
    const file = from.resolve(`@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`);
    expect([locale, languageBytes[locale]]).toEqual([locale, statSync(file).size]);
  }
});

test('each language has one size, that of its file, on whichever page it is offered', () => {
  for (const own of all) {
    const offered = new ScanLanguages(own, () => Promise.reject(new Error('none')));
    expect(offered.bytesOf()).toBe(languageBytes[own]);
    for (const second of all) expect(offered.bytesOf(second)).toBe(languageBytes[second]);
  }
});

test('Arabic alone says what comes with it, and no other choice brings anything unsaid', async () => {
  const arabic = new ScanLanguages('ar', () => Promise.resolve(recogniser()));
  expect(arabic.helper).toBe('fr');
  for (const second of all.filter((one) => one !== 'ar')) {
    arabic.choose(second);
    await arabic.ready();
    expect(arabic.helper).toBeUndefined();
    const other = new ScanLanguages(second, () => Promise.resolve(recogniser()));
    expect(other.helper).toBeUndefined();
    other.choose('ar');
    expect(other.helper).toBeUndefined();
  }
});

type Load = (languages: readonly Locale[]) => Promise<Recogniser>;
let load: ReturnType<typeof vi.fn<Load>>;
let languages: ScanLanguages;
const ended = vi.fn();
const recogniser = (): Recogniser => ({ read: vi.fn(), end: ended });
beforeEach(() => {
  ended.mockClear();
  load = vi.fn<Load>(() => Promise.resolve(recogniser()));
  languages = new ScanLanguages('en', load);
});

test('loads nothing by itself, and one language once when it is asked for', async () => {
  expect(languages.state).toEqual({ own: 'en', second: undefined, status: 'waiting' });
  expect(load).not.toHaveBeenCalled();
  const seen: string[] = [];
  languages.subscribe(({ status }) => seen.push(status));
  await Promise.all([languages.ready(), languages.ready()]);
  expect(load).toHaveBeenCalledExactlyOnceWith(['en']);
  expect(seen).toEqual(['loading', 'ready']);
});

test('a second language takes the place of what was loaded, and the last choice counts', async () => {
  await languages.ready();
  const slow = Promise.withResolvers<Recogniser>();
  const late = vi.fn();
  load.mockImplementationOnce(() => slow.promise);
  languages.choose('ar');
  expect(ended).toHaveBeenCalledTimes(1);
  expect(languages.state).toEqual({ own: 'en', second: 'ar', status: 'loading' });
  languages.choose('de');
  await languages.ready();
  expect(languages.state).toEqual({ own: 'en', second: 'de', status: 'ready' });
  expect(load.mock.calls.map(([asked]) => asked)).toEqual([['en'], ['en', 'ar'], ['en', 'de']]);
  // What comes too late is freed.
  slow.resolve({ read: vi.fn(), end: late });
  await vi.waitFor(() => {
    expect(late).toHaveBeenCalledTimes(1);
  });
  expect(languages.state.status).toBe('ready');
});

test('whoever waits goes on waiting when it fails, until a later try succeeds', async () => {
  load.mockImplementationOnce(() => Promise.reject(new Error('offline')));
  const done = vi.fn();
  void languages.ready().then(done);
  await vi.waitFor(() => {
    expect(languages.state.status).toBe('failed');
  });
  expect(done).not.toHaveBeenCalled();
  languages.retry();
  await vi.waitFor(() => {
    expect(done).toHaveBeenCalledTimes(1);
  });
});

test('the next try of the whole tool asks for them only if they are lost', async () => {
  await languages.ready();
  languages.again();
  expect(load).toHaveBeenCalledTimes(1);
  load.mockImplementationOnce(() => Promise.reject(new Error('offline')));
  languages.choose('ar');
  await vi.waitFor(() => {
    expect(languages.state.status).toBe('failed');
  });
  languages.again();
  await vi.waitFor(() => {
    expect(languages.state.status).toBe('ready');
  });
  expect(load).toHaveBeenLastCalledWith(['en', 'ar']);
});

test('the end frees what was loaded', async () => {
  await languages.ready();
  languages.end();
  expect(ended).toHaveBeenCalledTimes(1);
});
