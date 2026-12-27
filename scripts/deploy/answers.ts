import https from 'node:https';

/** Something a site must answer, and the bytes it must answer with. */
export interface Expected {
  readonly url: string;
  readonly built: Buffer;
}

interface Options {
  /** Milliseconds to go on at least, for the servers that this computer does not reach. */
  readonly atLeast?: number;
  readonly answerOf?: (url: string) => Promise<Buffer | undefined>;
  readonly now?: () => number;
  readonly pause?: (time: number) => Promise<void>;
  readonly say?: (line: string) => void;
}

/** Rounds in a row in which every answer is the new version. */
const ROUNDS = 4;
/** Files of each site in a round. Each round takes other ones. */
const FILES = 12;
const PAUSE = 2_000;
/** A connection that takes longer is given up, and its file is asked for again over a new one. */
const PATIENCE = 5_000;
const TRIES = 4;
const LIMIT = 300_000;

/**
 * After a deployment Cloudflare gives some requests the version before for a while: 53 seconds in S30, and
 * up to two and a half minutes. So this asks each site for its files, each time over a new connection, until
 * all are of the new version four times in a row. It sees the servers that answer this computer, and no
 * others. A request that gets lost says nothing about the version: its round does not count, and the
 * rounds before it still do.
 */
export async function waitUntilServed(
  sites: readonly (readonly Expected[])[],
  options: Options = {},
): Promise<void> {
  const {
    atLeast = 0,
    answerOf = overOwnConnection,
    now = Date.now,
    pause = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time)),
    say = console.log,
  } = options;
  const start = now();
  const seconds = () => ((now() - start) / 1000).toFixed(0);
  let inARow = 0;
  for (let round = 0; inARow < ROUNDS || now() - start < atLeast; round++) {
    if (now() - start > LIMIT) {
      throw new Error(`After ${seconds()} s this version does not answer everywhere`);
    }
    const asked = sites.flatMap((files) =>
      Array.from({ length: Math.min(FILES, files.length) }, (_, at) => {
        return files[(round * FILES + at) % files.length];
      }),
    );
    let [old, lost] = [0, 0];
    await eightAtATime(asked, async (file) => {
      if (file === undefined) return;
      let answer: Buffer | undefined;
      for (let left = TRIES; answer === undefined && left > 0; left--) {
        answer = await answerOf(file.url);
      }
      if (answer === undefined) lost++;
      else if (!file.built.equals(answer)) old++;
    });
    if (old > 0) inARow = 0;
    else if (lost === 0) inARow++;
    if (old + lost > 0) {
      say(
        `${seconds()} s: ${String(old)} of ${String(asked.length)} answers are not of this version, ${String(lost)} did not come`,
      );
    }
    await pause(PAUSE);
  }
  say(`This version answers everywhere, seen after ${seconds()} s`);
}

export async function eightAtATime<Item>(
  items: readonly Item[],
  work: (item: Item) => Promise<void>,
) {
  const left = [...items];
  const line = async () => {
    for (let item = left.shift(); item !== undefined; item = left.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: 8 }, line));
}

/** Over a connection of its own, which may lead to another server than the last. */
const overOwnConnection = (url: string): Promise<Buffer | undefined> =>
  new Promise((resolve) => {
    const giveUp = () => {
      resolve(undefined);
    };
    https
      .get(
        url,
        {
          agent: false,
          headers: { 'user-agent': 'Mozilla/5.0 (live check)' },
          signal: AbortSignal.timeout(PATIENCE),
        },
        (answer) => {
          const parts: Buffer[] = [];
          answer.on('data', (part: Buffer) => parts.push(part));
          answer.on('end', () => {
            resolve(Buffer.concat(parts));
          });
          answer.on('error', giveUp);
        },
      )
      .on('error', giveUp);
  });
