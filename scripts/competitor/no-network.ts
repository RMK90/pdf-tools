import dns from 'node:dns';
import net from 'node:net';

/** Loaded by the tests before the scripts, which must never contact anyone. */
const refuse = (): never => {
  throw new Error('This script must not use the network');
};
globalThis.fetch = refuse;
net.Socket.prototype.connect = refuse;
dns.lookup = refuse as unknown as typeof dns.lookup;
