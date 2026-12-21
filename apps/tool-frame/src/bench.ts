import { EngineError, type RemoteEngine } from '@pdf-tools/pdf-core';
import { startEngine } from '@pdf-tools/pdf-core/browser';
import type { BenchResult } from './bench-result.ts';

declare global {
  var runBench: (place: 'worker' | 'page') => Promise<BenchResult>;
}

/** The engine in a worker, as the tools use it. */
const inWorker = () => {
  const session = startEngine();
  return Promise.resolve({
    engine: session.engine,
    end: () => {
      session.end();
    },
  });
};

/** The engine on the page itself. Browsers can slow down a page to imitate a phone, not a worker. */
const onPage = async () => {
  const { createMupdfEngine } = await import('../../../packages/pdf-core/src/mupdf-engine.ts');
  const { bytesSource } = await import('../../../packages/pdf-core/src/engine.ts');
  const direct = createMupdfEngine();
  const engine: Pick<
    RemoteEngine,
    'open' | 'renderPage' | 'merge' | 'save' | 'pageCount' | 'memoryBytes'
  > = {
    open: async (file) => direct.open(bytesSource(new Uint8Array(await file.arrayBuffer()))),
    renderPage: (...values) => Promise.resolve(direct.renderPage(...values)),
    merge: (...values) => Promise.resolve(direct.merge(...values)),
    save: (...values) => Promise.resolve(direct.save(...values)),
    pageCount: (...values) => Promise.resolve(direct.pageCount(...values)),
    memoryBytes: () => Promise.resolve(direct.memoryBytes()),
  };
  return { engine, end: () => undefined };
};

globalThis.runBench = async (place) => {
  const [first, second] = document.querySelector('input')?.files ?? [];
  if (first === undefined || second === undefined) throw new Error('Choose two files');

  const times: Record<string, number> = {};
  const memory: Record<string, number> = {};
  const timed = async <Result>(name: string, action: () => Promise<Result>): Promise<Result> => {
    const start = performance.now();
    const result = await action();
    times[name] = performance.now() - start;
    return result;
  };

  const { engine, end } = await timed('load engine', async () => {
    const loaded = await (place === 'worker' ? inWorker() : onPage());
    await loaded.engine.memoryBytes();
    return loaded;
  });
  const step = async <Result>(name: string, action: () => Promise<Result>): Promise<Result> => {
    const result = await timed(name, action);
    memory[name] = await engine.memoryBytes();
    return result;
  };

  try {
    const a = await step('open', () => engine.open(first));
    await step('render page 1', () => engine.renderPage(a, 0, 1.5));
    const b = await step('open second', () => engine.open(second));
    const merged = await step('merge', () => engine.merge([a, b]));
    await step('save', () => engine.save(merged));
    return { times, memory, outputPages: await engine.pageCount(merged) };
  } catch (error) {
    return { times, memory, error: error instanceof EngineError ? error.code : String(error) };
  } finally {
    end();
  }
};
