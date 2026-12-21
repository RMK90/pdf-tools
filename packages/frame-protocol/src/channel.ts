import type { FrameMessage, ShellMessage } from './messages.ts';

/** The part of Window that is needed here. */
interface Peer {
  postMessage(message: unknown, targetOrigin: string): void;
}

export interface Listener<Message> {
  /** The window that receives the messages. */
  readonly target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  /** The only window whose messages count. Read on every message, since a frame can be replaced. */
  readonly source: () => unknown;
  /** The only origin whose messages count. */
  readonly origin: string;
  /** Returns undefined for anything outside the schema. */
  readonly parse: (data: unknown) => Message | undefined;
  readonly onMessage: (message: Message) => void;
}

/** Listens for valid messages from one window on one origin. Returns a function that stops it. */
export function listen<Message>(options: Listener<Message>): () => void {
  const handle = (event: Event) => {
    const { origin, source, data } = event as MessageEvent<unknown>;
    if (origin !== options.origin || source === null || source !== options.source()) return;
    const message = options.parse(data);
    if (message !== undefined) options.onMessage(message);
  };
  options.target.addEventListener('message', handle);
  return () => {
    options.target.removeEventListener('message', handle);
  };
}

/** Sends to one exact origin, never to "*". */
export function send(peer: Peer, origin: string, message: ShellMessage | FrameMessage): void {
  peer.postMessage(message, origin);
}
