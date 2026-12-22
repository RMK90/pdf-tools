import { EngineError, type EngineSession, type RemoteEngine } from '@pdf-tools/pdf-core';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { statusOf } from './status.ts';
import { Workspace, type Operation } from './workspace.ts';

/** What a fake file does when it is opened. */
interface Behaviour {
  readonly password?: string;
  /** Has a password, but only to limit what may be done. It opens without one. */
  readonly opensFreely?: boolean;
  readonly error?: 'corrupt' | 'engine-failure';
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
  const engine = {
    open: (opened: File, password?: string) => {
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
    renderPage: () => Promise.resolve({ width: 1, height: 1, pixels: new Uint8ClampedArray(4) }),
    close: (id: number) => {
      log.push(`close ${open.get(id)?.name ?? '?'}`);
      open.delete(id);
      return Promise.resolve();
    },
  } as unknown as RemoteEngine;
  const start = (): EngineSession => {
    sessions++;
    open.clear();
    const thumbnails = { want: () => undefined, onThumbnail: () => () => undefined };
    return { engine, thumbnails, end: () => log.push('end') };
  };
  const namesOf = (ids: readonly number[]) => ids.map((id) => open.get(id)?.name);
  return { log, start, namesOf, sessions: () => sessions };
}

let fake: ReturnType<typeof fakeEngine>;
let operate: ReturnType<typeof vi.fn<Operation>>;
let workspace: Workspace;
beforeEach(() => {
  behaviours.clear();
  fake = fakeEngine();
  operate = vi.fn<Operation>(() => Promise.resolve(new Blob(['result'])));
  workspace = new Workspace({
    accepts: ['application/pdf'],
    multiFile: true,
    maxBytes: 100,
    outputName: 'merged.pdf',
    startEngine: fake.start,
    operate,
  });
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

  test('reports progress', async () => {
    workspace.add([file('a.pdf')]);
    await settle();
    const shares: number[] = [];
    workspace.subscribe(({ job }) => {
      if (job.type === 'working') shares.push(job.share);
    });
    operate.mockImplementation((_engine, _task, onProgress) => {
      onProgress(0.5);
      return Promise.resolve(new Blob());
    });
    await workspace.start({});
    expect(shares).toEqual([0, 0.5]);
  });

  test('can be cancelled: the engine stops, the files stay and open again', async () => {
    workspace.add([file('a.pdf', { password: 'right' })]);
    await settle();
    await workspace.unlock(keyOf('a.pdf'), 'right');
    const late = Promise.withResolvers<Blob>();
    operate.mockReturnValueOnce(late.promise);
    const cancelled = workspace.start({});
    await vi.waitFor(() => {
      expect(operate).toHaveBeenCalled();
    });
    workspace.cancel();
    expect(fake.log.at(-1)).toBe('end');
    expect(workspace.state).toMatchObject({ job: { type: 'idle' }, notice: { type: 'cancelled' } });
    late.resolve(new Blob());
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
