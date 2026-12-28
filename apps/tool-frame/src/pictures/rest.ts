/** So long the page may stand still, in milliseconds. */
const SPELL = 24;

/**
 * Lets the page draw and answer between two parts of a long work. Asked often, and most times there is
 * nothing to wait for.
 */
export function restful(): () => Promise<void> | undefined {
  let since = 0;
  return () => {
    const now = performance.now();
    if (now - since < SPELL) return undefined;
    return new Promise((resolve) => {
      // A timer would wait for longer each time.
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => {
        port1.close();
        since = performance.now();
        resolve();
      };
      port2.postMessage(undefined);
    });
  };
}
