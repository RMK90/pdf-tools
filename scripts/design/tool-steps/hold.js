/* Keeps back what a worker answers for as long as "window.holdsAnswers" is true, so that a tool can be seen at work. */
(() => {
  const Own = globalThis.Worker;
  if (Own === undefined) return;
  const held = [];
  globalThis.Worker = class extends Own {
    constructor(...settings) {
      super(...settings);
      this.addEventListener('message', (event) => {
        if (globalThis.holdsAnswers !== true) return;
        event.stopImmediatePropagation();
        held.push([this, event]);
      });
    }
  };
  globalThis.releaseAnswers = () => {
    globalThis.holdsAnswers = false;
    for (const [worker, { data, ports }] of held.splice(0))
      worker.dispatchEvent(new MessageEvent('message', { data, ports: [...ports] }));
  };
})();
