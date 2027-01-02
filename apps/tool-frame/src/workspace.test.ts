import {
  EngineError,
  type EngineSession,
  type FormField,
  type LineChange,
  type RemoteEngine,
} from '@pdf-tools/pdf-core';
import { editPages } from '@pdf-tools/ui';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { statusOf } from './status.ts';
import {
  LOADING_SHOWS,
  Workspace,
  type AddingHost,
  type Operation,
  type Output,
  type WorkspaceSetup,
} from './workspace.ts';

/** What a fake file does when it is opened. */
interface Behaviour {
  readonly password?: string;
  /** Has a password, but only to limit what may be done. It opens without one. */
  readonly opensFreely?: boolean;
  readonly error?: 'corrupt' | 'engine-failure';
  /** Opens, and then its fonts cannot be read. */
  readonly hasOddFonts?: boolean;
}
const behaviours = new Map<string, Behaviour>();
const file = (name: string, behaviour: Behaviour = {}, size = 10) => {
  behaviours.set(name, behaviour);
  return new File(['x'.repeat(size)], name, { type: 'application/pdf' });
};

/** Stands in for the engine in its worker. Records what is asked of it. */
function fakeEngine() {
  const log: string[] = [];
  const open = new Map<number, { name: string }>();
  let lastId = 0;
  let sessions = 0;
  const wishes: [number, number[]][] = [];
  const listeners = new Set<(document: number, page: number, image: Blob) => void>();
  const renders: string[] = [];
  let isBroken = false;
  let isUnreachable = false;
  const engine = {
    openDamaged: (opened: File) => {
      open.set(++lastId, { name: opened.name });
      log.push(`openDamaged ${opened.name}`);
      return Promise.resolve(lastId);
    },
    memoryBytes: () =>
      isUnreachable
        ? Promise.reject(new EngineError('not-loaded'))
        : isBroken
          ? Promise.reject(new EngineError('engine-failure'))
          : Promise.resolve(1),
    open: (opened: File, password?: string) => {
      if (isUnreachable) return Promise.reject(new EngineError('not-loaded'));
      const { password: right, opensFreely = false, error } = behaviours.get(opened.name) ?? {};
      if (error !== undefined) return Promise.reject(new EngineError(error));
      const isWrong = right !== undefined && password !== right;
      if (isWrong && !(opensFreely && password === undefined)) {
        return Promise.reject(new EngineError('encrypted-needs-password'));
      }
      open.set(++lastId, { name: opened.name });
      log.push(`open ${opened.name}`);
      return Promise.resolve(lastId);
    },
    pageCount: () => Promise.resolve(3),
    pageSizes: (id: number) =>
      Promise.resolve(
        open.get(id)?.name === 'one-page.pdf'
          ? [[50, 50]]
          : [
              [100, 200],
              [200, 100],
              [100, 200],
            ],
      ),
    outlinePages: () => Promise.resolve([0, 2]),
    // Each page has its number in its own file as its text, and a link to the page after it.
    pageToRead: (id: number, page: number, lines: readonly LineChange[] = []) => {
      const said = lines.map((line) => ` ${String(line.page)}: ${line.text}`).join('');
      log.push(`read ${open.get(id)?.name ?? '?'} ${String(page)}${said}`);
      const box = [0, 0, 1, 1];
      const links = [
        { box, to: { page: page + 1, share: 0 } },
        { box, to: { address: 'tel:1' } },
      ];
      return Promise.resolve({ text: { lines: [] }, links });
    },
    textsFrom: (id: number, from: number, _time: number, lines: readonly LineChange[] = []) => {
      const said = lines.map((line) => ` ${String(line.page)}: ${line.text}`).join('');
      const text = `${open.get(id)?.name ?? '?'} ${String(from)}${said}`;
      return Promise.resolve({ texts: [text], next: from + 1 });
    },
    outline: (id: number) =>
      behaviours.get(open.get(id)?.name ?? '')?.hasOddFonts === true
        ? Promise.reject(new EngineError('engine-failure'))
        : Promise.resolve([{ title: 'Start', level: 0, to: { page: 0, share: 0 } }]),
    partsBySize: (_id: number, maxBytes: number, onProgress?: (share: number) => void) => {
      if (maxBytes === 13) return Promise.reject(new EngineError('engine-failure'));
      onProgress?.(1);
      return Promise.resolve({ parts: [[0, 1], [2]], tooLarge: [2] });
    },
    useFonts: () => {
      log.push('fonts');
      return Promise.resolve();
    },
    formFields: () => Promise.resolve({ kind: 'fields', fields: [] }),
    arabicReport: (id: number) =>
      behaviours.get(open.get(id)?.name ?? '')?.hasOddFonts === true
        ? Promise.reject(new EngineError('engine-failure'))
        : Promise.resolve({ repairs: 5 }),
    /** One page of three at a time. The second is a scan, and the third has letters without a name. */
    lookForWord: (id: number, from: number) => {
      log.push(`look ${open.get(id)?.name ?? '?'} ${String(from)}`);
      return Promise.resolve({
        scans: from === 1 ? [1] : [],
        forms: [],
        unreadable: from === 2 ? [2] : [],
        readable: from === 1 ? 0 : 1,
        next: from + 1,
      });
    },
    stillUnreadable: (id: number, pages: readonly number[]) => {
      if (behaviours.get(open.get(id)?.name ?? '')?.hasOddFonts === true)
        return Promise.reject(new EngineError('engine-failure'));
      log.push(`still ${pages.join(' ')}`);
      return Promise.resolve([]);
    },
    drawStamp: () => Promise.reject(new EngineError('unsupported-text')),
    renderPage: (_id: number, page: number, size: number | { fit: number }) => {
      if (typeof size === 'object') renders.push(`${String(page)} at ${String(size.fit)}`);
      return Promise.resolve({ width: 1, height: 1, pixels: new Uint8ClampedArray(4) });
    },
    close: (id: number) => {
      log.push(`close ${open.get(id)?.name ?? '?'}`);
      open.delete(id);
      return Promise.resolve();
    },
  } as unknown as RemoteEngine;
  const start = (): EngineSession => {
    sessions++;
    open.clear();
    const thumbnails = {
      want: (document: number, wanted: readonly { page: number; priority: number }[]) => {
        wishes.push([document, wanted.map(({ page }) => page)]);
      },
      onThumbnail: (listener: (document: number, page: number, image: Blob) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    return { engine, thumbnails, end: () => log.push('end') };
  };
  const namesOf = (ids: readonly number[]) => ids.map((id) => open.get(id)?.name);
  const deliver = (document: number, page: number) => {
    for (const listener of listeners) listener(document, page, new Blob(['jpeg']));
  };
  const breakNext = (broken: boolean) => {
    isBroken = broken;
  };
  const loseLine = (lost: boolean) => {
    isUnreachable = lost;
  };
  return {
    loseLine,
    log,
    renders,
    start,
    namesOf,
    sessions: () => sessions,
    wishes,
    deliver,
    breakNext,
  };
}

let fake: ReturnType<typeof fakeEngine>;
let operate: ReturnType<typeof vi.fn<Operation>>;
let workspace: Workspace;
beforeEach(() => {
  behaviours.clear();
  fake = fakeEngine();
  operate = vi.fn<Operation>(() => Promise.resolve(output()));
  workspace = new Workspace(setup());
});

const output = (): Output => ({ name: 'merged.pdf', blob: new Blob(['result']) });
const setup = (change: Partial<WorkspaceSetup> = {}): WorkspaceSetup => ({
  accepts: ['application/pdf'],
  multiFile: true,
  showsPages: 'none',
  maxBytes: 100,
  startEngine: fake.start,
  operate,
  ...change,
});

const states = () => workspace.state.files.map(({ file: { name }, state }) => [name, state.type]);
const settle = () =>
  vi.waitFor(() => {
    expect(states().map(([, type]) => type)).not.toContain('opening');
  });
const keyOf = (name: string) =>
  workspace.state.files.find((entry) => entry.file.name === name)?.key ?? '';

describe('files', () => {
  test('open one by one and report their pages', async () => {
    workspace.add([file('a.pdf'), file('b.pdf')]);
    expect(states()).toEqual([
      ['a.pdf', 'opening'],
      ['b.pdf', 'opening'],
    ]);
    expect(workspace.state.notice).toEqual({ type: 'added', count: 2 });
    await settle();
    expect(workspace.state.files[0]?.state).toMatchObject({ type: 'ready', pages: 3 });
  });

  test('can be worked on before their first page is drawn', async () => {
    const seen: string[] = [];
    workspace.subscribe(({ files: [entry] }) => {
      if (entry?.state.type !== 'ready') return;
      seen.push(entry.state.thumbnail === undefined ? 'ready' : 'drawn');
    });
    workspace.add([file('a.pdf')]);
    await vi.waitFor(() => {
      expect(seen).toEqual(['ready', 'drawn']);
    });
  });

  test('a tool for damaged files opens what the others refuse', async () => {
    workspace = new Workspace(setup({ takesDamaged: true }));
    workspace.add([file('bad.pdf', { error: 'corrupt' })]);
    await settle();
    expect(states()).toEqual([['bad.pdf', 'ready']]);
    expect(fake.log).toContain('openDamaged bad.pdf');
  });

  test('work that has only something to say offers no file', async () => {
    const report = { type: 'repair', outcome: 'sound' } as const;
    operate.mockResolvedValue({ report });
    workspace.add([file('a.pdf')]);
    await settle();
    await workspace.start({});
    expect(workspace.state.job).toEqual({ type: 'answered', report });
    // The page around the tool cannot tell it from a result.
    expect(statusOf(workspace.state)).toEqual({ type: 'status', status: 'done' });
    workspace.edit();
    expect(workspace.state.job).toEqual({ type: 'idle' });
  });

  test('a damaged file is marked and does not stop the others', async () => {
    workspace.add([file('bad.pdf', { error: 'corrupt' }), file('b.pdf')]);
    await settle();
    expect(states()).toEqual([
      ['bad.pdf', 'failed'],
      ['b.pdf', 'ready'],
    ]);
    expect(statusOf(workspace.state)).toEqual({ type: 'status', status: 'error', code: 'corrupt' });
    workspace.remove(keyOf('bad.pdf'));
    expect(statusOf(workspace.state)).toEqual({ type: 'status', status: 'idle' });
  });

  test('too many bytes leave the list as it is', () => {
    workspace.add([file('a.pdf', {}, 60)]);
    workspace.add([file('b.pdf', {}, 60)]);
    expect(states()).toEqual([['a.pdf', 'opening']]);
    expect(workspace.state.notice).toEqual({ type: 'too-large' });
    expect(statusOf(workspace.state)).toMatchObject({ code: 'too-large' });
  });

  test('move and leave, with a notice for people who cannot see it', () => {
    workspace.add([file('a.pdf'), file('b.pdf')]);
    workspace.move(0, 1);
    expect(states().map(([name]) => name)).toEqual(['b.pdf', 'a.pdf']);
    expect(workspace.state.notice).toEqual({ type: 'moved', name: 'a.pdf', position: 2, total: 2 });
    workspace.move(1, 2);
    expect(states().map(([name]) => name)).toEqual(['b.pdf', 'a.pdf']);
    workspace.remove(keyOf('b.pdf'));
    expect(states().map(([name]) => name)).toEqual(['a.pdf']);
    expect(workspace.state.notice).toEqual({ type: 'removed', name: 'b.pdf' });
  });

  test('a file that is removed before its turn is never opened', async () => {
    workspace.add([file('a.pdf'), file('b.pdf')]);
    workspace.remove(keyOf('a.pdf'));
    await settle();
    expect(fake.log).toEqual(['open b.pdf']);
  });

  test('a file that is removed while it opens is closed again', async () => {
    workspace.add([file('a.pdf')]);
    await Promise.resolve();
    expect(fake.log).toEqual(['open a.pdf']);
    workspace.remove(keyOf('a.pdf'));
    await vi.waitFor(() => {
      expect(fake.log).toEqual(['open a.pdf', 'close a.pdf']);
    });
  });
});

describe('warming up', () => {
  test('starts the engine that the first file then uses, and shows nothing of it', async () => {
    const { state } = workspace;
    await workspace.warmUp();
    expect(workspace.state).toBe(state);
    expect(fake.sessions()).toBe(1);
    workspace.add([file('a.pdf')]);
    await settle();
    expect(fake.sessions()).toBe(1);
  });

  test('an engine that could not load is given up, so that the first file starts a new one', async () => {
    fake.breakNext(true);
    await workspace.warmUp();
    fake.breakNext(false);
    workspace.add([file('a.pdf')]);
    await settle();
    expect(fake.sessions()).toBe(2);
    expect(states()).toEqual([['a.pdf', 'ready']]);
  });

  test('says that it loads when that takes long, and stops saying so', async () => {
    vi.useFakeTimers();
    try {
      let arrive = () => {};
      const slow = new Promise<never>((resolve) => {
        arrive = resolve as () => void;
      });
      workspace = new Workspace(setup({ textFonts: () => slow }));
      void workspace.warmUp();
      await vi.advanceTimersByTimeAsync(LOADING_SHOWS - 1);
      expect(workspace.state.isLoading).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      expect(workspace.state.isLoading).toBe(true);
      // The page around the tool is told nothing new.
      expect(statusOf(workspace.state)).toEqual({ type: 'status', status: 'idle' });
      arrive();
      await vi.advanceTimersByTimeAsync(0);
      expect(workspace.state.isLoading).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test('does nothing once an engine runs', async () => {
    workspace.add([file('a.pdf')]);
    await workspace.warmUp();
    expect(fake.sessions()).toBe(1);
  });
});

describe('a file of the tool that does not arrive', () => {
  test('is said while there is no file, and asked for again', async () => {
    fake.loseLine(true);
    await workspace.warmUp();
    expect(workspace.state.notLoaded).toBe(true);
    expect(statusOf(workspace.state)).toEqual({ type: 'status', status: 'idle' });
    fake.loseLine(false);
    workspace.retry();
    expect(workspace.state.notLoaded).toBe(false);
    await vi.waitFor(() => {
      expect(fake.sessions()).toBe(2);
    });
    workspace.add([file('a.pdf')]);
    await settle();
    expect([fake.sessions(), states()]).toEqual([2, [['a.pdf', 'ready']]]);
  });

  test('is said once for all files that wait, which open with the next try', async () => {
    fake.loseLine(true);
    workspace.add([file('a.pdf'), file('b.pdf')]);
    await settle();
    expect(workspace.state.files.map(({ state }) => state)).toEqual([
      { type: 'failed', code: 'not-loaded' },
      { type: 'failed', code: 'not-loaded' },
    ]);
    expect(workspace.state.notLoaded).toBe(true);
    // One long wait, and not one for each file.
    expect(fake.sessions()).toBe(1);
    // The page around the tool cannot tell which file of the tool it was.
    expect(statusOf(workspace.state)).toMatchObject({ code: 'engine-failure' });
    fake.loseLine(false);
    workspace.retry();
    expect(states().map(([, type]) => type)).toEqual(['opening', 'opening']);
    await settle();
    expect(states().map(([, type]) => type)).toEqual(['ready', 'ready']);
    expect(fake.log.filter((line) => line.startsWith('open'))).toEqual([
      'open a.pdf',
      'open b.pdf',
    ]);
    expect(workspace.state.notLoaded).toBe(false);
  });

  test('is asked for again when another file is added, for all of them', async () => {
    fake.loseLine(true);
    workspace.add([file('a.pdf')]);
    await settle();
    fake.loseLine(false);
    workspace.add([file('b.pdf')]);
    await settle();
    expect(states().map(([, type]) => type)).toEqual(['ready', 'ready']);
    expect(workspace.state.notLoaded).toBe(false);
  });

  test('keeps the password that was typed out of the state, and asks for it again', async () => {
    workspace.add([file('a.pdf', { password: 'secret' })]);
    await settle();
    fake.loseLine(true);
    await workspace.unlock(keyOf('a.pdf'), 'secret');
    expect(states()).toEqual([['a.pdf', 'failed']]);
    fake.loseLine(false);
    workspace.retry();
    await settle();
    expect(states()).toEqual([['a.pdf', 'locked']]);
  });

  test('is a font: the same, although the engine is there', async () => {
    let isLost = true;
    const files = { arabic: new Blob(['a']), latin: new Blob(['l']) };
    const textFonts = () =>
      isLost ? Promise.reject(new EngineError('not-loaded')) : Promise.resolve(files);
    workspace = new Workspace(setup({ textFonts }));
    await workspace.warmUp();
    expect(workspace.state.notLoaded).toBe(true);
    workspace.add([file('a.pdf')]);
    await settle();
    expect(states()).toEqual([['a.pdf', 'failed']]);
    isLost = false;
    workspace.retry();
    await settle();
    expect(states()).toEqual([['a.pdf', 'ready']]);
  });

  test('is what a tool without the engine needs', async () => {
    let isLost = true;
    const prepare = () =>
      isLost ? Promise.reject(new EngineError('not-loaded')) : Promise.resolve();
    const readPicture = () => Promise.resolve({ width: 4, height: 2, thumbnail: undefined });
    const local = vi.fn(() => Promise.resolve(output()));
    workspace = new Workspace(
      setup({ accepts: ['image/*'], readPicture, operate: { local, prepare } }),
    );
    await workspace.warmUp();
    expect(workspace.state.notLoaded).toBe(true);
    workspace.add([new File(['x'], 'a.png', { type: 'image/png' })]);
    await settle();
    expect(states()).toEqual([['a.png', 'failed']]);
    isLost = false;
    workspace.retry();
    await settle();
    expect(states()).toEqual([['a.png', 'ready']]);
  });

  test('is asked for when pictures are added, which open without it', async () => {
    const readPicture = () => Promise.resolve({ width: 4, height: 2, thumbnail: undefined });
    workspace = new Workspace(setup({ accepts: ['image/*'], readPicture }));
    fake.loseLine(true);
    await workspace.warmUp();
    workspace.add([new File(['x'], 'a.png', { type: 'image/png' })]);
    await settle();
    expect(fake.sessions()).toBe(2);
    expect([states(), workspace.state.notLoaded]).toEqual([[['a.png', 'ready']], true]);
    fake.loseLine(false);
    workspace.retry();
    await settle();
    expect([fake.sessions(), workspace.state.notLoaded]).toEqual([3, false]);
  });

  test('is met by the work itself: the files stay, and the work starts again', async () => {
    const readPicture = () => Promise.resolve({ width: 4, height: 2, thumbnail: undefined });
    workspace = new Workspace(setup({ accepts: ['image/*'], readPicture }));
    workspace.add([new File(['x'], 'a.png', { type: 'image/png' })]);
    await settle();
    operate.mockRejectedValueOnce(new EngineError('not-loaded'));
    await workspace.start({});
    expect(workspace.state.job).toEqual({ type: 'failed', code: 'not-loaded' });
    await workspace.start({});
    expect(workspace.state.job.type).toBe('done');
  });
});

describe('passwords', () => {
  test('a locked file asks until the password is right', async () => {
    workspace.add([file('a.pdf', { password: 'right' })]);
    await settle();
    const state = () => workspace.state.files[0]?.state;
    expect(state()).toEqual({ type: 'locked', isWrong: false, isChecking: false });

    await workspace.unlock(keyOf('a.pdf'), 'wrong');
    expect(state()).toEqual({ type: 'locked', isWrong: true, isChecking: false });
    await workspace.unlock(keyOf('a.pdf'), 'right');
    expect(state()).toMatchObject({ type: 'ready' });
    expect(workspace.state.notice).toEqual({ type: 'unlocked', name: 'a.pdf' });
  });

  test('a file that opens freely is used without asking, whatever limits its author set', async () => {
    workspace.add([file('a.pdf', { password: 'owner', opensFreely: true })]);
    await settle();
    expect(workspace.state.files[0]?.state).toMatchObject({ type: 'ready' });
  });

  test('never enter the state, which the interface could show', async () => {
    workspace.add([file('a.pdf', { password: 'right' })]);
    await settle();
    await workspace.unlock(keyOf('a.pdf'), 'right');
    expect(JSON.stringify(workspace.state)).not.toContain('right');
  });
});

describe('going on with another tool', () => {
  test('hands over what was made, with its names and types, and nothing before that', async () => {
    workspace.add([file('a.pdf')]);
    await settle();
    expect(workspace.results()).toEqual([]);
    await workspace.start({});
    const [made] = workspace.results();
    expect([made?.name, made?.type, await made?.text()]).toEqual([
      'merged.pdf',
      'application/pdf',
      'result',
    ]);
  });

  test('hands over each of several files, and not their ZIP', async () => {
    const parts = ['a-1.png', 'a-2.png'].map((name) => ({ name, blob: new Blob([name]) }));
    operate.mockResolvedValue({ parts, archive: { name: 'a.zip', blob: new Blob(['zip']) } });
    workspace.add([file('a.pdf')]);
    await settle();
    await workspace.start({});
    expect(workspace.results().map(({ name, type }) => [name, type])).toEqual([
      ['a-1.png', 'image/png'],
      ['a-2.png', 'image/png'],
    ]);
  });

  test('ends with nothing left: no file, no result, no engine, no listener', async () => {
    workspace.add([file('a.pdf')]);
    await settle();
    await workspace.start({});
    const seen = vi.fn();
    workspace.subscribe(seen);
    workspace.end();
    expect(workspace.results()).toEqual([]);
    expect(workspace.state.files).toEqual([]);
    expect(fake.log).toContain('end');
    expect(seen).not.toHaveBeenCalled();
  });
});

describe('the job', () => {
  test('works on the files in their order and offers the result', async () => {
    workspace.add([file('a.pdf'), file('b.pdf')]);
    await settle();
    workspace.move(0, 1);
    const work = workspace.start({ outline: 'keep' });
    expect(workspace.state.job).toEqual({ type: 'working', share: 0 });
    await work;
    const [{ ids, names, options } = { ids: [], names: [], options: {} }] =
      operate.mock.calls[0]?.slice(1, 2) as Parameters<Operation>[1][];
    expect(fake.namesOf(ids)).toEqual(['b.pdf', 'a.pdf']);
    expect(names).toEqual(['b.pdf', 'a.pdf']);
    expect(options).toEqual({ outline: 'keep' });
    expect(workspace.state.job).toMatchObject({ type: 'done', name: 'merged.pdf', bytes: 6 });
    expect(statusOf(workspace.state)).toEqual({ type: 'status', status: 'done' });
  });

  test('gives the work the size of each file, and shows what the work reports', async () => {
    workspace.add([file('a.pdf', {}, 25)]);
    await settle();
    const report = { before: 25, unchanged: false, target: 20, reached: true };
    operate.mockResolvedValueOnce({ name: 'a-compressed.pdf', blob: new Blob(['x']), report });
    await workspace.start({});
    const [task] = operate.mock.calls[0]?.slice(1, 2) as Parameters<Operation>[1][];
    expect(task?.sizes).toEqual([25]);
    expect(workspace.state.job).toMatchObject({ type: 'done', bytes: 1, report });
  });

  test('reports progress', async () => {
    workspace.add([file('a.pdf')]);
    await settle();
    const shares: number[] = [];
    workspace.subscribe(({ job }) => {
      if (job.type === 'working') shares.push(job.share);
    });
    operate.mockImplementation((_engine, _task, onProgress) => {
      onProgress(0.5);
      return Promise.resolve(output());
    });
    await workspace.start({});
    expect(shares).toEqual([0, 0.5]);
  });

  test('can be cancelled: the engine stops, the files stay and open again', async () => {
    workspace.add([file('a.pdf', { password: 'right' })]);
    await settle();
    await workspace.unlock(keyOf('a.pdf'), 'right');
    const late = Promise.withResolvers<Output>();
    operate.mockReturnValueOnce(late.promise);
    const cancelled = workspace.start({});
    await vi.waitFor(() => {
      expect(operate).toHaveBeenCalled();
    });
    workspace.cancel();
    expect(fake.log.at(-1)).toBe('end');
    expect(workspace.state).toMatchObject({ job: { type: 'idle' }, notice: { type: 'cancelled' } });
    late.resolve(output());
    await cancelled;
    expect(workspace.state.job).toEqual({ type: 'idle' });

    // The password is still known, so nobody has to type it again.
    await workspace.start({});
    expect(workspace.state.job.type).toBe('done');
    expect(fake.sessions()).toBe(2);
  });

  test('a failure gives its code, and the next attempt gets a new engine', async () => {
    workspace.add([file('a.pdf')]);
    await settle();
    operate.mockRejectedValueOnce(new EngineError('too-large'));
    await workspace.start({});
    expect(workspace.state.job).toEqual({ type: 'failed', code: 'too-large' });
    await workspace.start({});
    expect(workspace.state.job.type).toBe('done');
    expect(fake.sessions()).toBe(2);
  });

  test('the result can be looked at, with the password of the file, until people go on', async () => {
    workspace.add([file('a.pdf', { password: 'right' })]);
    await settle();
    await workspace.unlock(keyOf('a.pdf'), 'right');
    expect(await workspace.drawResult(0, 50)).toBeUndefined();
    behaviours.set('', { password: 'right' });
    await workspace.start({});
    expect(await workspace.drawResult(1, 50)).toMatchObject({ width: 1 });
    expect(await workspace.drawResult(2, 50)).toMatchObject({ width: 1 });
    expect(fake.log.filter((line) => line === 'open ')).toHaveLength(1);
    workspace.edit();
    expect(fake.log.at(-1)).toBe('close ');
    expect(await workspace.drawResult(0, 50)).toBeUndefined();
  });

  test('each of several results can be looked at, with one of them open at a time', async () => {
    operate.mockResolvedValue({
      parts: [
        { name: 'one.pdf', blob: new Blob(['1']) },
        { name: 'two.pdf', blob: new Blob(['2']) },
      ],
      archive: { name: 'all.zip', blob: new Blob(['z']) },
    });
    behaviours.set('', {});
    workspace.add([file('a.pdf')]);
    await settle();
    await workspace.start({});
    const looks = [workspace.drawResult(0, 50), workspace.drawResult(0, 50, 1)];
    expect(await Promise.all(looks)).toEqual([
      expect.objectContaining({ width: 1 }),
      expect.objectContaining({ width: 1 }),
    ]);
    expect(await workspace.resultPages(1)).toHaveLength(3);
    expect(await workspace.drawResult(0, 50, 2)).toBeUndefined();
    expect(fake.log.slice(-3)).toEqual(['open ', 'close ', 'open ']);
  });

  test('a result with a new password is opened with it, and the state never holds it', async () => {
    behaviours.set('', { password: 'new' });
    workspace.add([file('a.pdf')]);
    await settle();
    await workspace.start({}, { newPassword: 'new' });
    expect(await workspace.resultPages()).toHaveLength(3);
    expect(JSON.stringify(workspace.state)).not.toContain('new');
    workspace.edit();
    await workspace.start({});
    expect(await workspace.resultPages()).toBeUndefined();
  });

  test('its result is given back when the files change or everything starts again', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    workspace.add([file('a.pdf')]);
    await settle();
    await workspace.start({});
    workspace.edit();
    expect(revoke).toHaveBeenCalledOnce();
    expect(workspace.state.job).toEqual({ type: 'idle' });
    expect(states()).toHaveLength(1);
    await workspace.start({});
    workspace.restart();
    expect(states()).toEqual([]);
    revoke.mockRestore();
  });
});

describe('the pages of a file', () => {
  beforeEach(() => {
    workspace = new Workspace(setup({ multiFile: false, showsPages: 'grid' }));
  });
  const ready = async () => {
    workspace.add([file('a.pdf')]);
    await vi.waitFor(() => {
      expect(workspace.state.pages).toBeDefined();
    });
  };

  test('are known with their shapes once the file is open, and only in tools that show them', async () => {
    await ready();
    expect(workspace.state.pages?.items.map(({ page }) => page)).toEqual([0, 1, 2]);
    expect(workspace.state.pages?.shapes[1]).toEqual({ width: 200, height: 100 });
    expect(workspace.state.pages?.chapters).toEqual([0, 2]);

    workspace = new Workspace(setup());
    workspace.add([file('b.pdf')]);
    await settle();
    expect(workspace.state.pages).toBeUndefined();
  });

  test('change as asked, with a notice, and go to the work', async () => {
    await ready();
    workspace.editPages({ type: 'toggle', position: 1 });
    expect(workspace.state.notice).toEqual({
      type: 'pages',
      change: { type: 'chosen', page: 2, isChosen: true, count: 1 },
    });
    await workspace.start({});
    const [task] = operate.mock.calls[0]?.slice(1, 2) as Parameters<Operation>[1][];
    expect([...(task?.pages?.selected ?? [])]).toEqual([1]);
  });

  test('a change that changes nothing leaves the notice as it was', async () => {
    await ready();
    const { notice } = workspace.state;
    workspace.editPages({ type: 'move', from: 0, to: 9 });
    expect(workspace.state.notice).toBe(notice);
  });

  test('are forgotten with the file', async () => {
    await ready();
    workspace.restart();
    expect(workspace.state.pages).toBeUndefined();
  });

  test('pictures are asked for in order of urgency, and given an address when they arrive', async () => {
    await ready();
    const changed = vi.fn();
    workspace.pageImages.subscribe(changed);
    workspace.pageImages.want([2, 0]);
    await vi.waitFor(() => {
      expect(fake.wishes.at(-1)?.[1]).toEqual([2, 0]);
    });
    const [document] = fake.wishes.at(-1) ?? [];
    fake.deliver(document ?? 0, 2);
    expect(workspace.pageImages.get(2)).toMatch(/^blob:/);
    expect(workspace.pageImages.get(0)).toBeUndefined();
    expect(changed).toHaveBeenCalledOnce();
  });

  test('the pictures in the grid come before the one in the list of files', async () => {
    await ready();
    const thumbnail = () => {
      const state = workspace.state.files[0]?.state;
      return state?.type === 'ready' ? state.thumbnail : undefined;
    };
    workspace.pageImages.want([0]);
    await vi.waitFor(() => {
      expect(fake.wishes).toHaveLength(1);
    });
    expect(fake.renders).toEqual([]);
    fake.deliver(fake.wishes[0]?.[0] ?? 0, 0);
    await vi.waitFor(() => {
      expect(thumbnail()).toBeDefined();
    });
  });

  test('pages of another file are drawn from it, and work gets both files', async () => {
    const more = { key: 'added 1', file: file('more.pdf'), first: 3, count: 3, hasFields: true };
    let host: AddingHost | undefined;
    const end = vi.fn();
    workspace = new Workspace(
      setup({
        showsPages: 'grid',
        addsPages: (given) => {
          host = given;
          return {
            add: () => {
              const { pages } = given.state();
              const shapes = Array.from({ length: 3 }, () => ({ width: 1, height: 1 }));
              if (pages !== undefined) {
                given.update({ pages: editPages(pages, { type: 'insert', at: 0, shapes }).state });
              }
              return Promise.resolve([3, 4, 5]);
            },
            answer: () => undefined,
            sourceOf: (page) => (page >= 3 && page < 6 ? more : undefined),
            follow: () => undefined,
            end,
          };
        },
      }),
    );
    workspace.add([file('a.pdf')]);
    await settle();
    expect(await workspace.addPages('blank', { page: 0, side: 'before' })).toEqual([3, 4, 5]);

    workspace.pageImages.want([5, 0]);
    await vi.waitFor(() => {
      expect(fake.log).toContain('open more.pdf');
      expect(fake.wishes.slice(-2).map(([, pages]) => pages)).toEqual([[0], [2]]);
    });
    fake.deliver(fake.wishes.at(-1)?.[0] ?? 0, 2);
    expect(workspace.pageImages.get(5)).toMatch(/^blob:/);
    expect(workspace.pageImages.get(2)).toBeUndefined();
    await workspace.pageImages.large(4, 700);
    expect(fake.renders).toContain('1 at 700');

    // Words, links and what is looked for come from there too, and links lead to pages of that file.
    const { reader } = workspace;
    expect((await reader.page(4))?.links.map(({ to }) => to)).toEqual([
      { page: 5, share: 0 },
      { address: 'tel:1' },
    ]);
    expect(fake.log.at(-1)).toBe('read more.pdf 1');
    expect(await reader.texts(2)).toEqual({ texts: ['a.pdf 2'], next: 3 });
    expect(await reader.texts(4)).toEqual({ texts: ['more.pdf 1'], next: 5 });
    // Changed lines go with the file that they are in, by its own numbers.
    const lines = [
      { page: 2, line: 7, text: 'one' },
      { page: 4, line: 0, text: 'two' },
    ];
    await reader.page(4, lines);
    expect(fake.log.at(-1)).toBe('read more.pdf 1 1: two');
    expect((await reader.texts(2, lines))?.texts).toEqual(['a.pdf 2 2: one']);
    expect((await reader.texts(4, lines))?.texts).toEqual(['more.pdf 1 1: two']);
    // A page whose file was let go has none, and does not end a search.
    expect(await reader.texts(6)).toEqual({ texts: [''], next: 7 });

    await workspace.start({});
    const [, task] = operate.mock.lastCall ?? [];
    expect(task?.added).toMatchObject([{ key: 'added 1', first: 3, count: 3, hasFields: true }]);
    expect(fake.namesOf(task?.added?.map(({ id }) => id) ?? [])).toEqual(['more.pdf']);

    host?.close('added 1');
    expect(fake.log.at(-1)).toBe('close more.pdf');
    end.mockClear();
    workspace.restart();
    expect(end).toHaveBeenCalled();
  });

  test('a page is drawn larger on request, to the size asked for', async () => {
    await ready();
    const large = await workspace.pageImages.large(1, 900);
    expect(large).toEqual({ width: 1, height: 1, pixels: new Uint8ClampedArray(4) });
    expect(fake.renders).toContain('1 at 900');
  });

  test('are cut into files of a size by the engine, which may start again after a failure', async () => {
    workspace = new Workspace(setup({ showsPages: 'grid' }));
    expect(await workspace.partsBySize(500)).toBeUndefined();
    workspace.add([file('a.pdf')]);
    await settle();
    const shares: number[] = [];
    const found = await workspace.partsBySize(500, (share) => shares.push(share));
    expect(found).toEqual({ parts: [[0, 1], [2]], tooLarge: [2] });
    expect(shares).toEqual([1]);
    expect(await workspace.partsBySize(13)).toBeUndefined();
    expect(fake.log.at(-1)).toBe('end');
    expect(await workspace.partsBySize(500)).toBeDefined();
  });

  test('are read for the editor, and a file that is gone or cannot be read says nothing', async () => {
    workspace = new Workspace(setup({ showsPages: 'grid' }));
    expect(await workspace.reader.outline()).toBeUndefined();
    workspace.add([file('a.pdf')]);
    await settle();
    expect(await workspace.reader.outline()).toHaveLength(1);
    const late = workspace.reader.outline();
    workspace.remove(keyOf('a.pdf'));
    expect(await late).toBeUndefined();
    workspace.add([file('odd.pdf', { hasOddFonts: true })]);
    await settle();
    expect(await workspace.reader.outline()).toBeUndefined();
  });

  test('of a file that is gone by then come to nothing', async () => {
    workspace = new Workspace(setup({ showsPages: 'grid' }));
    workspace.add([file('a.pdf')]);
    await settle();
    const found = workspace.partsBySize(500);
    workspace.remove(keyOf('a.pdf'));
    expect(await found).toBeUndefined();
  });

  test('pictures asked for as soon as the pages are known are sent for', async () => {
    // The grid appears with the pages, and asks for its pictures at once.
    const stop = workspace.subscribe(({ pages }) => {
      if (pages === undefined) return;
      stop();
      workspace.pageImages.want([0]);
    });
    await ready();
    await vi.waitFor(() => {
      expect(fake.wishes.at(-1)?.[1]).toEqual([0]);
    });
  });

  test('several results come with each part and one archive of them all', async () => {
    await ready();
    const part = (name: string) => ({ name, blob: new Blob([name]) });
    operate.mockResolvedValueOnce({
      parts: [part('a-pages-1.pdf'), part('a-pages-2-3.pdf')],
      archive: { name: 'a-split.zip', blob: new Blob(['zip']) },
    });
    await workspace.start({});
    expect(workspace.state.job).toMatchObject({
      type: 'done',
      name: 'a-split.zip',
      bytes: 3,
      parts: [
        { name: 'a-pages-1.pdf', bytes: 13 },
        { name: 'a-pages-2-3.pdf', bytes: 15 },
      ],
    });
  });
});

describe('tools for pictures', () => {
  const picture = { width: 4, height: 2, thumbnail: undefined };
  const readPicture = vi.fn((chosen: File) =>
    chosen.name === 'bad.png'
      ? Promise.reject(new EngineError('unsupported-file'))
      : Promise.resolve(picture),
  );

  test('read pictures without opening them in the engine, and get the files themselves', async () => {
    workspace = new Workspace(setup({ accepts: ['image/*'], readPicture }));
    const [a, bad] = ['a.png', 'bad.png'].map(
      (name) => new File(['x'], name, { type: 'image/png' }),
    );
    if (a === undefined || bad === undefined) return;
    workspace.add([a, bad]);
    await settle();
    expect(workspace.state.files.map(({ state }) => state)).toEqual([
      { type: 'ready', pages: 1, thumbnail: undefined, pixels: { width: 4, height: 2 } },
      { type: 'failed', code: 'unsupported-file' },
    ]);
    workspace.remove(keyOf('bad.png'));
    await workspace.start({});
    expect(operate.mock.calls[0]?.[1]).toMatchObject({ ids: [], files: [a] });
    expect(fake.log).toEqual([]);
  });

  test('never start the engine when the browser does the work by itself', async () => {
    const local = vi.fn(() => Promise.resolve(output()));
    workspace = new Workspace(setup({ accepts: ['image/*'], readPicture, operate: { local } }));
    await workspace.warmUp();
    workspace.add([new File(['x'], 'a.png', { type: 'image/png' })]);
    await settle();
    await workspace.start({});
    expect(workspace.state.job.type).toBe('done');
    expect(fake.sessions()).toBe(0);
  });
});

describe('tools that write on pages', () => {
  const fonts = { arabic: new Blob(['a']), latin: new Blob(['l']) };
  const ready = async () => {
    workspace.add([file('a.pdf')]);
    await settle();
  };

  test('have the fonts before a file is ready, so that nothing is fetched later', async () => {
    let arrive: (files: typeof fonts) => void = () => undefined;
    const textFonts = () =>
      new Promise<typeof fonts>((resolve) => {
        arrive = resolve;
      });
    workspace = new Workspace(setup({ multiFile: false, showsPages: 'stage', textFonts }));
    workspace.add([file('a.pdf')]);
    await vi.waitFor(() => {
      expect(fake.log).toContain('open a.pdf');
    });
    expect(states()).toEqual([['a.pdf', 'opening']]);
    arrive(fonts);
    await settle();
    expect(fake.log).toContain('fonts');
    expect(states()).toEqual([['a.pdf', 'ready']]);
  });

  test('show the pages of the first file, whichever that is', async () => {
    workspace = new Workspace(setup({ showsPages: 'stage' }));
    const shown = () => workspace.state.pages?.shapes.length;
    workspace.add([file('a.pdf'), file('one-page.pdf')]);
    await settle();
    expect(shown()).toBe(3);
    workspace.move(1, 0);
    expect(shown()).toBe(1);
    workspace.remove(keyOf('one-page.pdf'));
    expect(shown()).toBe(3);
    workspace.remove(keyOf('a.pdf'));
    expect(shown()).toBeUndefined();
  });

  test('say so when the fonts cannot be loaded', async () => {
    const textFonts = () => Promise.reject(new Error('offline'));
    workspace = new Workspace(setup({ textFonts }));
    await ready();
    expect(workspace.state.files[0]?.state).toEqual({ type: 'failed', code: 'engine-failure' });
  });

  test('know the fields of a form, and forget them with the file', async () => {
    workspace = new Workspace(setup({ multiFile: false, showsPages: 'stage', readsForm: true }));
    await ready();
    expect(workspace.state.form).toEqual({ kind: 'fields', fields: [] });
    workspace.remove(keyOf('a.pdf'));
    expect(workspace.state.form).toBeUndefined();
    expect(workspace.state.pages).toBeUndefined();
  });

  describe('what the fonts say of the letters', () => {
    const readsLetters = () =>
      new Workspace(setup({ multiFile: false, showsPages: 'stage', readsLetters: true }));

    test('is read by itself, and forgotten with the file', async () => {
      workspace = readsLetters();
      await ready();
      await vi.waitFor(() => {
        expect(workspace.state.letters).toEqual({ repairs: 5 });
      });
      workspace.edit();
      expect(workspace.state.letters).toEqual({ repairs: 5 });
      workspace.remove(keyOf('a.pdf'));
      expect(workspace.state.letters).toBeUndefined();
    });

    test('a file in which it cannot be read says that it failed', async () => {
      workspace = readsLetters();
      workspace.add([file('odd.pdf', { hasOddFonts: true })]);
      await vi.waitFor(() => {
        expect(workspace.state.files[0]?.state).toEqual({ type: 'failed', code: 'engine-failure' });
      });
      expect(workspace.state.letters).toBeUndefined();
    });
  });

  describe('what a Word file would not have', () => {
    const looks = () =>
      new Workspace(setup({ multiFile: false, showsPages: 'stage', looksForWord: true }));
    const done = {
      scans: [1],
      forms: [],
      unreadable: [],
      readable: 2,
      looked: 3,
      isDone: true,
    };
    const isDone = () =>
      vi.waitFor(() => {
        expect(workspace.state.word).toEqual(done);
      });

    test('is looked for page by page, and forgotten with the file', async () => {
      workspace = looks();
      const seen: (number | undefined)[] = [];
      workspace.subscribe(({ word }) => seen.push(word?.looked));
      await ready();
      await isDone();
      expect(seen).toEqual(expect.arrayContaining([1, 2, 3]));
      // Letters without a name may be Arabic that the work repairs.
      expect(fake.log).toContain('still 2');
      workspace.remove(keyOf('a.pdf'));
      expect(workspace.state.word).toBeUndefined();
    });

    test('waits for work that begins earlier, and goes on when that is cancelled', async () => {
      workspace = looks();
      const never = Promise.withResolvers<Output>();
      operate.mockReturnValueOnce(never.promise);
      // After the first page, which is sooner than a test can wait for.
      const stop = workspace.subscribe(({ word }) => {
        if (word?.looked !== 1) return;
        stop();
        void workspace.start({});
      });
      workspace.add([file('a.pdf')]);
      await vi.waitFor(() => {
        expect(operate).toHaveBeenCalled();
      });
      expect(workspace.state.word?.isDone).not.toBe(true);
      workspace.cancel();
      await isDone();
    });

    test('and when it failed, or somebody comes back from the result', async () => {
      for (const work of [
        () => Promise.reject(new EngineError('engine-failure')),
        () => Promise.resolve(output()),
      ]) {
        workspace = looks();
        operate.mockImplementationOnce(work);
        workspace.add([file('a.pdf')]);
        await settle();
        await workspace.start({});
        if (workspace.state.job.type === 'done') workspace.edit();
        await isDone();
      }
    });

    test('a file in which it cannot be looked for says that it failed', async () => {
      workspace = looks();
      workspace.add([file('odd.pdf', { hasOddFonts: true })]);
      await vi.waitFor(() => {
        expect(workspace.state.files[0]?.state).toEqual({ type: 'failed', code: 'engine-failure' });
      });
    });
  });

  describe('a look ahead that a tool brings', () => {
    const seenOf = (looked: number) => ({
      ...{ scans: [], forms: [], unreadable: [], tables: [], unsure: [] },
      ...{ readable: looked, looked, isDone: looked === 3 },
    });
    /** Undefined for a file in which it cannot be done. */
    const looks = (step: () => ReturnType<typeof seenOf> | undefined) =>
      new Workspace(
        setup({
          multiFile: false,
          showsPages: 'stage',
          lookAhead: {
            isDone: ({ tables }) => tables?.isDone === true,
            step: () => {
              const tables = step();
              return tables === undefined
                ? Promise.reject(new EngineError('engine-failure'))
                : Promise.resolve({ tables });
            },
          },
        }),
      );
    const isDone = () =>
      vi.waitFor(() => {
        expect(workspace.state.tables).toEqual(seenOf(3));
      });

    test('goes on until it is done, and is forgotten with the file', async () => {
      let looked = 0;
      workspace = looks(() => seenOf(++looked));
      const seen: (number | undefined)[] = [];
      workspace.subscribe(({ tables }) => seen.push(tables?.looked));
      await ready();
      await isDone();
      expect(seen).toEqual(expect.arrayContaining([1, 2, 3]));
      workspace.remove(keyOf('a.pdf'));
      expect(workspace.state.tables).toBeUndefined();
    });

    test('lets the work go first, and goes on when that is cancelled', async () => {
      let looked = 0;
      workspace = looks(() => seenOf(++looked));
      const never = Promise.withResolvers<Output>();
      operate.mockReturnValueOnce(never.promise);
      const stop = workspace.subscribe(({ tables }) => {
        if (tables?.looked !== 1) return;
        stop();
        void workspace.start({});
      });
      workspace.add([file('a.pdf')]);
      await vi.waitFor(() => {
        expect(operate).toHaveBeenCalled();
      });
      expect(workspace.state.tables?.isDone).toBe(false);
      workspace.cancel();
      await isDone();
    });

    test('a file in which it fails says so', async () => {
      workspace = looks(() => undefined);
      workspace.add([file('a.pdf')]);
      await vi.waitFor(() => {
        expect(workspace.state.files[0]?.state).toEqual({ type: 'failed', code: 'engine-failure' });
      });
    });
  });

  test('hand on what was entered, and keep none of it', async () => {
    await ready();
    const input = { newPassword: 'geheim', formValues: { 1: 'privat' } };
    await workspace.start({}, input);
    expect(operate.mock.calls[0]?.[1].input).toEqual(input);
    expect(JSON.stringify(workspace.state)).not.toMatch(/geheim|privat/);
  });

  test('hand on no code word of a form', async () => {
    const pin = { key: '7', type: 'text', value: '', isSecret: true } as FormField;
    const formFields = () => Promise.resolve({ kind: 'fields' as const, fields: [pin] });
    const startEngine = () => {
      const session = fake.start();
      return { ...session, engine: { ...session.engine, formFields } };
    };
    const reads = { multiFile: false, showsPages: 'stage', readsForm: true } as const;
    workspace = new Workspace(setup({ ...reads, startEngine }));
    await ready();
    await workspace.start({}, { formValues: { 7: 'geheim', 8: 'seen' } });
    expect(operate.mock.calls[0]?.[1].input.formValues).toEqual({ 7: '', 8: 'seen' });
  });

  test('tell the interface when text cannot be written, and go on', async () => {
    await ready();
    const bad = { type: 'text', text: '漢' } as never;
    expect(await workspace.drawStamp(bad, 100)).toBeUndefined();
    operate.mockRejectedValueOnce(new EngineError('unsupported-text'));
    await workspace.start({});
    expect(workspace.state.job).toEqual({ type: 'failed', code: 'unsupported-text' });
  });
});

/** As the tool that reads scans has it, see docs/tools/ocr.md. */
describe('a tool that loads something first, and then starts by itself', () => {
  const photo = (name: string) => new File(['x'], name, { type: 'image/jpeg' });
  let languages: PromiseWithResolvers<undefined>;
  const picturesToPdf = vi.fn((_engine: RemoteEngine, files: readonly File[]) =>
    Promise.resolve(new File(['pdf'], `${String(files.length)}.pdf`, { type: 'application/pdf' })),
  );
  const ended = vi.fn();
  const again = vi.fn();
  beforeEach(() => {
    languages = Promise.withResolvers();
    again.mockClear();
    picturesToPdf.mockClear();
    ended.mockClear();
    workspace = new Workspace(
      setup({
        accepts: ['application/pdf', 'image/*'],
        multiFile: false,
        beforeFile: { ready: () => languages.promise, again, end: ended },
        picturesToPdf,
        startsItself: true,
      }),
    );
  });
  const jobType = () => workspace.state.job.type;

  test('a file waits for it, and nothing opens the file before', async () => {
    workspace.add([file('a.pdf')]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(states()).toEqual([['a.pdf', 'opening']]);
    expect(fake.log).toEqual([]);
    languages.resolve(undefined);
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(operate).toHaveBeenCalledTimes(1);
  });

  test('a file that was taken away while it waited is never opened', async () => {
    workspace.add([file('a.pdf')]);
    workspace.restart();
    workspace.add([file('b.pdf')]);
    languages.resolve(undefined);
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(fake.log).not.toContain('open a.pdf');
    expect(operate).toHaveBeenCalledTimes(1);
  });

  test('a locked file starts once its password is right', async () => {
    languages.resolve(undefined);
    workspace.add([file('a.pdf', { password: 'right' })]);
    await vi.waitFor(() => {
      expect(states()).toEqual([['a.pdf', 'locked']]);
    });
    expect(operate).not.toHaveBeenCalled();
    await workspace.unlock(keyOf('a.pdf'), 'right');
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
  });

  test('when the tool does not arrive, all pictures wait, and the next try asks for everything', async () => {
    languages.resolve(undefined);
    picturesToPdf.mockRejectedValueOnce(new EngineError('not-loaded'));
    workspace.add([photo('1.jpg'), photo('2.jpg')]);
    await vi.waitFor(() => {
      expect(workspace.state.notLoaded).toBe(true);
    });
    expect(states()).toEqual([['1.jpg', 'failed']]);
    expect(again).not.toHaveBeenCalled();
    workspace.retry();
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(again).toHaveBeenCalledTimes(1);
    expect(picturesToPdf.mock.calls.at(-1)?.[1].map(({ name }) => name)).toEqual([
      '1.jpg',
      '2.jpg',
    ]);
  });

  test('pictures become one file, in their order', async () => {
    languages.resolve(undefined);
    workspace.add([photo('1.jpg'), photo('2.jpg')]);
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(picturesToPdf.mock.calls[0]?.[1].map(({ name }) => name)).toEqual(['1.jpg', '2.jpg']);
    expect(states()).toEqual([['2.pdf', 'ready']]);
    expect(fake.log).toContain('open 2.pdf');
  });

  test('of several files that are not all pictures the first is taken, and that is said', async () => {
    languages.resolve(undefined);
    workspace.add([file('a.pdf'), photo('1.jpg')]);
    expect(workspace.state.notice).toEqual({ type: 'added', count: 1, isFirstOnly: true });
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(states()).toEqual([['a.pdf', 'ready']]);
    expect(picturesToPdf).not.toHaveBeenCalled();
    // Nobody could have read it before the work began.
    expect(workspace.state.notice).toMatchObject({ isFirstOnly: true });
  });

  test('that a file is there is not said during the work', async () => {
    languages.resolve(undefined);
    workspace.add([file('a.pdf')]);
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(workspace.state.notice).toBeUndefined();
  });

  test('stopping keeps the pages that were read, and cancels when there are none', async () => {
    languages.resolve(undefined);
    let say: Parameters<Operation>[2] = () => undefined;
    const stopped = vi.fn();
    operate.mockImplementation((_engine, _task, onProgress, { stop, cancelled }) => {
      say = onProgress;
      return new Promise((resolve) => {
        stop.addEventListener('abort', () => {
          stopped(cancelled.aborted);
          resolve(output());
        });
      });
    });
    workspace.add([file('a.pdf')]);
    await vi.waitFor(() => {
      expect(operate).toHaveBeenCalledTimes(1);
    });
    say(0.1, { done: 0, total: 3 });
    workspace.stop();
    expect(workspace.state.job).toEqual({ type: 'idle' });
    expect(workspace.state.notice).toEqual({ type: 'cancelled' });
    expect(stopped).not.toHaveBeenCalled();

    void workspace.start({});
    await vi.waitFor(() => {
      expect(operate).toHaveBeenCalledTimes(2);
    });
    say(0.4, { done: 1, total: 3 });
    expect(workspace.state.job).toEqual({
      type: 'working',
      share: 0.4,
      pages: { done: 1, total: 3 },
    });
    workspace.stop();
    await vi.waitFor(() => {
      expect(jobType()).toBe('done');
    });
    expect(stopped).toHaveBeenCalledExactlyOnceWith(false);
  });

  test('ends what it loaded together with itself', () => {
    workspace.end();
    expect(ended).toHaveBeenCalledTimes(1);
  });
});
