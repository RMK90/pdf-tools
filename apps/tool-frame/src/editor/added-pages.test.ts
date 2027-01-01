import { EngineError, type FormInfo } from '@pdf-tools/pdf-core';
import { editPages, initialPages, type PageEdit, type ToolState } from '@pdf-tools/ui';
import { beforeEach, describe, expect, test } from 'vitest';
import type { AddingHost } from '../workspace.ts';
import { PagesFromElsewhere } from './added-pages.ts';

const pdf = (name: string, size = 10) =>
  new File(['x'.repeat(size)], name, { type: 'application/pdf' });
const fieldOn = (page: number): FormInfo => ({
  kind: 'fields',
  fields: [{ key: '7 0 R', page, name: 'name' } as unknown as FormInfo['fields'][number]],
});

let state: ToolState;
let open: Map<string, string>;
let closed: string[];
let passwords: Record<string, string>;
let isBroken: boolean;
let added: PagesFromElsewhere;

beforeEach(() => {
  const shape = { width: 100, height: 200 };
  state = {
    files: [{ key: 'file 1', file: pdf('own.pdf', 30), state: { type: 'ready' } }],
    pages: initialPages([shape, shape, shape]),
    form: { kind: 'none', fields: [] },
  } as unknown as ToolState;
  open = new Map();
  closed = [];
  passwords = { 'locked.pdf': 'right' };
  isBroken = false;
  const names: string[] = [];
  const host: AddingHost = {
    maxBytes: 100,
    state: () => state,
    update: (change) => {
      state = { ...state, ...change };
    },
    engine: () =>
      ({
        pageSizes: (id: number) =>
          Promise.resolve(
            names[id] === 'two.pdf'
              ? [
                  [50, 60],
                  [70, 80],
                ]
              : [[50, 60]],
          ),
        formFields: (id: number) =>
          Promise.resolve(
            names[id] === 'two.pdf' ? fieldOn(1) : ({ kind: 'none', fields: [] } as const),
          ),
      }) as unknown as ReturnType<AddingHost['engine']>,
    open: (key, { name }, password) => {
      if (name === 'damaged.pdf') return Promise.reject(new EngineError('corrupt'));
      if (name === 'crash.pdf') return Promise.reject(new EngineError('engine-failure'));
      const right = passwords[name];
      if (right !== undefined && password !== right) {
        return Promise.reject(new EngineError('encrypted-needs-password'));
      }
      open.set(key, name);
      return Promise.resolve(names.push(name) - 1);
    },
    close: (key) => {
      if (open.delete(key)) closed.push(key);
    },
    giveUp: () => {
      isBroken = true;
    },
  };
  added = new PagesFromElsewhere(host);
});

const order = () => state.pages?.items.map(({ page }) => page);
const edit = (wanted: PageEdit) => {
  if (state.pages === undefined) return;
  state = { ...state, pages: editPages(state.pages, wanted).state };
  added.follow();
};
const soon = () => new Promise((resolve) => setTimeout(resolve));

describe('pages of other files', () => {
  test('stand beside the page that was named, all in one step', async () => {
    const pages = await added.add([pdf('two.pdf'), pdf('one.pdf')], { page: 1, side: 'after' });
    expect(pages).toEqual([3, 4, 5]);
    expect(order()).toEqual([0, 1, 3, 4, 5, 2]);
    expect(await added.add([pdf('one.pdf')], { page: 3, side: 'before' })).toEqual([6]);
    expect(order()).toEqual([0, 1, 6, 3, 4, 5, 2]);
    expect(added.sourceOf(2)).toBeUndefined();
    expect(added.sourceOf(4)).toMatchObject({ first: 3, count: 2, hasFields: true });
    edit({ type: 'undo' });
    edit({ type: 'undo' });
    expect(order()).toEqual([0, 1, 2]);
  });

  test('stay open while undo or redo can bring them back, and no longer', async () => {
    await added.add([pdf('two.pdf')], { page: 0, side: 'after' });
    edit({ type: 'undo' });
    expect(closed).toEqual([]);
    edit({ type: 'redo' });
    expect(order()).toEqual([0, 3, 4, 1, 2]);
    edit({ type: 'undo' });
    // Something else is done now, so that they cannot come back.
    edit({ type: 'move', from: 0, to: 1 });
    expect(closed).toHaveLength(1);
    expect(added.sourceOf(3)).toBeUndefined();
    expect(state.adding?.bytes).toBe(0);
  });

  test('bring their fields for as long as the page is there', async () => {
    await added.add([pdf('two.pdf')], { page: 2, side: 'after' });
    expect(state.form).toMatchObject({ kind: 'fields', fields: [{ page: 4, name: 'name' }] });
    expect(state.form?.fields[0]?.key).toMatch(/^added \d+:7 0 R$/);
    edit({ type: 'remove', positions: [4], leaves: true });
    expect(state.form).toEqual({ kind: 'none', fields: [] });
  });

  test('an empty page is as large as the one beside it, the way that is turned', async () => {
    edit({ type: 'rotate', pages: [0], turn: 90 });
    await added.add('blank', { page: 0, side: 'before' });
    expect(order()).toEqual([3, 0, 1, 2]);
    expect(await added.sourceOf(3)?.file.text()).toContain('/MediaBox[0 0 200 100]');
  });
});

describe('copies of pages', () => {
  const keys = () =>
    state.form?.fields.map(({ key, page }) => [key.replace(/added \d+:/, 'added '), page]);

  test('keep the file of their page open, and have its fields once more', async () => {
    await added.add([pdf('two.pdf')], { page: 2, side: 'after' });
    edit({ type: 'duplicate', positions: [4] });
    expect(order()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(keys()).toEqual([
      ['added 7 0 R', 4],
      ['copy 5:added 7 0 R', 5],
    ]);
    // Of the file, only the copy is left.
    edit({ type: 'remove', positions: [3, 4], leaves: true });
    expect(keys()).toEqual([['copy 5:added 7 0 R', 5]]);
    // Nothing can be brought back by undo any more.
    if (state.pages !== undefined) state = { ...state, pages: { ...state.pages, past: [] } };
    added.follow();
    expect(closed).toEqual([]);
    edit({ type: 'remove', positions: [3], leaves: true });
    if (state.pages !== undefined) state = { ...state, pages: { ...state.pages, past: [] } };
    added.follow();
    expect(closed).toHaveLength(1);
  });

  test('of the file itself have its fields too, and adding a file later keeps them apart', async () => {
    state = { ...state, form: fieldOn(0) };
    edit({ type: 'duplicate', positions: [0] });
    edit({ type: 'duplicate', positions: [1] });
    await added.add([pdf('two.pdf')], { page: 2, side: 'after' });
    expect(keys()).toEqual([
      ['7 0 R', 0],
      ['added 7 0 R', 6],
      ['copy 3:7 0 R', 3],
      ['copy 4:7 0 R', 4],
    ]);
    edit({ type: 'undo' });
    edit({ type: 'undo' });
    edit({ type: 'undo' });
    expect(keys()).toEqual([['7 0 R', 0]]);
  });
});

describe('what cannot be added', () => {
  test('a damaged file is named, and the others come', async () => {
    const files = [pdf('damaged.pdf'), pdf('one.pdf'), new File(['x'], 'notes.txt')];
    expect(await added.add(files, { page: 0, side: 'after' })).toEqual([3]);
    expect(state.adding?.refused).toEqual([
      { why: 'type', count: 1 },
      { why: 'failed', name: 'damaged.pdf', code: 'corrupt' },
    ]);
    expect(isBroken).toBe(false);
    // What was said is gone with the next try.
    await added.add([pdf('one.pdf')], { page: 0, side: 'after' });
    expect(state.adding?.refused).toEqual([]);
  });

  test('after a crash of the engine a new one starts', async () => {
    expect(await added.add([pdf('crash.pdf')], { page: 0, side: 'after' })).toEqual([]);
    expect(isBroken).toBe(true);
    expect(order()).toEqual([0, 1, 2]);
  });

  test('the limit is for all files together, with the open one', async () => {
    await added.add([pdf('one.pdf', 40)], { page: 0, side: 'after' });
    expect(await added.add([pdf('one.pdf', 31)], { page: 0, side: 'after' })).toEqual([]);
    expect(state.adding).toMatchObject({ refused: [{ why: 'limit', limit: 100 }], bytes: 40 });
  });
});

describe('a file with a password', () => {
  const add = () => added.add([pdf('locked.pdf'), pdf('one.pdf')], { page: 0, side: 'after' });

  test('waits for it, says when it is wrong, and never keeps it', async () => {
    const adding = add();
    await soon();
    expect(state.adding?.locked).toEqual({
      name: 'locked.pdf',
      state: { type: 'locked', isWrong: false, isChecking: false },
    });
    added.answer('wrong');
    await soon();
    expect(state.adding?.locked?.state.isWrong).toBe(true);
    added.answer('right');
    expect(await adding).toEqual([3, 4]);
    expect(state.adding).toEqual({ isOpening: false, locked: undefined, refused: [], bytes: 20 });
    expect(JSON.stringify(state)).not.toContain('right');
  });

  test('can be left out, and the others come', async () => {
    const adding = add();
    await soon();
    added.answer(undefined);
    expect(await adding).toEqual([3]);
    expect(state.adding?.refused).toEqual([]);
  });

  test('is forgotten with the file that it was for', async () => {
    const adding = add();
    await soon();
    added.end();
    expect(await adding).toEqual([]);
    expect([state.adding, order(), open.size]).toEqual([undefined, [0, 1, 2], 0]);
  });
});
