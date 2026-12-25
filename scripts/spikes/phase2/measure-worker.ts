// Listens first and loads the engine then: a message that comes while it loads would be lost.
self.addEventListener('message', ({ data }: MessageEvent<{ job: string; files: File[] }>) => {
  import('./jobs.ts')
    .then(({ runJob }) => runJob(data.job, data.files))
    .then(
      (result) => {
        self.postMessage({ result });
      },
      (error: unknown) => {
        self.postMessage({ error: String(error).slice(0, 200) });
      },
    );
});
