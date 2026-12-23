import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Frame } from '@playwright/test';

/**
 * What a page did while it stalled. Browsers other than Chromium offer no profile to a script, so
 * the page itself notes what it ran: the same in all of them, and cheap enough to be always on.
 * The benchmarks use synthetic files only, and message names are those of engine calls.
 */

/** Git-ignored. CI keeps it as an artifact. */
export const TRACES = fileURLToPath(new URL('../../bench-traces/', import.meta.url));

interface Note {
  readonly name: string;
  readonly from: number;
  readonly to: number;
}

/** The format of chrome://tracing and https://ui.perfetto.dev, which show such a file. */
export interface TraceFile {
  readonly traceEvents: readonly {
    readonly name: string;
    readonly ph: 'X';
    /** In microseconds. */
    readonly ts: number;
    readonly dur: number;
    readonly pid: number;
    readonly tid: number;
  }[];
  readonly otherData: Readonly<Record<string, string | number>>;
}

/**
 * For "addInitScript", before anything of the page runs. Notes callbacks of a millisecond or more,
 * every message to and from a worker, long tasks where the browser reports them, and the times
 * without any reaction. Text, because scripts have no types for pages.
 */
export const RECORD_STALLS = `(() => {
  if (window.stallNotes) return;
  const notes = window.stallNotes = [];
  const now = () => performance.now();
  const note = (name, from, to) => { if (notes.length < 100000) notes.push({ name, from, to }); };
  const nameOf = (data) => typeof data?.name === 'string' ? data.name : 'progress' in Object(data) ? 'progress' : 'result';
  const timed = (name, run) => function (...values) {
    const from = now();
    try { return run.apply(this, values); } finally {
      const to = now();
      if (to - from >= 1) note(name, from, to);
    }
  };
  for (const name of ['requestAnimationFrame', 'setTimeout']) {
    const native = window[name];
    window[name] = (run, ...rest) =>
      native.call(window, typeof run === 'function' ? timed(name, run) : run, ...rest);
  }
  const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype;
  const wrapped = new WeakMap();
  EventTarget.prototype.addEventListener = function (type, run, options) {
    if (typeof run !== 'function') return add.call(this, type, run, options);
    if (!wrapped.has(run)) wrapped.set(run, function (event) {
      const isMessage = event.type === 'message';
      const from = now();
      // Reading the data of a message is when a browser may unpack it.
      const name = 'on ' + event.type + (isMessage ? ': ' + nameOf(event.data) : '');
      try { return run.call(this, event); } finally {
        const to = now();
        if (isMessage || to - from >= 1) note(name, from, to);
      }
    });
    return add.call(this, type, wrapped.get(run), options);
  };
  EventTarget.prototype.removeEventListener = function (type, run, options) {
    return remove.call(this, type, wrapped.get(run) ?? run, options);
  };
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (data, ...rest) {
    const from = now();
    post.call(this, data, ...rest);
    note('send: ' + nameOf(data), from, now());
  };
  if (PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
    new PerformanceObserver((list) => {
      for (const { startTime, duration } of list.getEntries()) note('long task', startTime, startTime + duration);
    }).observe({ type: 'longtask', buffered: true });
  }
  let last = now();
  setInterval(() => {
    const time = now();
    if (time - last > 30) note('no reaction', last + 10, time);
    last = time;
  }, 10);
})()`;

/** One row each, so that what overlaps can be read. */
const rowOf = (name: string): number =>
  name === 'no reaction' ? 1 : name === 'long task' ? 2 : name.startsWith('send') ? 4 : 3;

/** Writes what the frame noted, if the stall is over the budget. Call it before the page closes. */
export async function saveStallTrace(
  frame: Frame,
  {
    name,
    stall,
    budget,
    folder = TRACES,
  }: { name: string; stall: number; budget: number; folder?: string },
): Promise<string | undefined> {
  if (stall <= budget) return undefined;
  const notes = await frame.evaluate<Note[]>('window.stallNotes');
  const trace: TraceFile = {
    traceEvents: notes.map(({ name: what, from, to }) => ({
      name: what,
      ph: 'X',
      ts: from * 1000,
      dur: (to - from) * 1000,
      pid: 1,
      tid: rowOf(what),
    })),
    otherData: { run: name, stall, budget, agent: await frame.evaluate('navigator.userAgent') },
  };
  mkdirSync(folder, { recursive: true });
  const label = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const file = path.join(folder, `${label}-${stall.toFixed(0)}ms-${String(Date.now())}.json`);
  writeFileSync(file, JSON.stringify(trace));
  console.error(`${name}: a stall of ${stall.toFixed(0)} ms. Trace: ${file}`);
  return file;
}
