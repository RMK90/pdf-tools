/** Of the page. The scripts are checked without the types of a browser. */
declare const document: {
  querySelector: (name: 'input') => { readonly files: Iterable<File> | null } | null;
};

Object.assign(globalThis, {
  /** On the page for phones: browsers can slow down a page, not a worker. */
  runSpike: async (job: string, place: 'worker' | 'page') => {
    const files = [...(document.querySelector('input')?.files ?? [])];
    if (place === 'page') {
      const { runJob } = await import('./jobs.ts');
      return { result: await runJob(job, files), stall: undefined };
    }
    let [stall, last] = [0, performance.now()];
    const tick = setInterval(() => {
      const now = performance.now();
      stall = Math.max(stall, now - last - 10);
      last = now;
    }, 10);
    const worker = new Worker(new URL('./measure-worker.ts', import.meta.url), { type: 'module' });
    const answer = await new Promise<object>((resolve) => {
      worker.addEventListener('message', ({ data }) => {
        resolve(data as object);
      });
      worker.addEventListener('error', ({ message }) => {
        resolve({ error: message });
      });
      worker.postMessage({ job, files });
    });
    clearInterval(tick);
    worker.terminate();
    return { ...answer, stall };
  },
});
