/** What the watcher of the lanes looks for (docs/TESTING.md, "Lanes"). */

export interface Process {
  readonly id: number;
  readonly started: string;
  readonly command: string;
}

/** Programs that take much of the computer. A shell or an editor in a worktree does not. */
const HEAVY =
  /(?:^|[\\/"])(?:node|chrome|headless_shell|firefox|playwright|python\d*|winword|pw_run)\b/i;

/** The lane in whose worktree a command works, by the first path in it that leads there. */
export function laneOf(command: string, worktrees: string, lanes: readonly string[]) {
  const plain = command.replaceAll('\\', '/').replaceAll(/\/+/g, '/').toLowerCase();
  const inside = `${worktrees.replaceAll('\\', '/').toLowerCase()}/`;
  const name = plain.split(inside)[1]?.split(/[/\s"']/)[0];
  return lanes.find((lane) => lane === name);
}

/** Commands of lanes that hold no place at this moment: somebody started them past run.sh, or left them behind. */
export function besideTheGate(
  processes: readonly Process[],
  held: ReadonlySet<string>,
  worktrees: string,
  lanes: readonly string[],
): { readonly lane: string; readonly process: Process }[] {
  return processes.flatMap((process) => {
    const lane = laneOf(process.command, worktrees, lanes);
    const isBeside = lane !== undefined && !held.has(lane) && HEAVY.test(process.command);
    return isBeside ? [{ lane, process }] : [];
  });
}

/** The lanes whose last commit and last note are older than this, in minutes, with the age of the newer one. */
export function silentLanes(
  lastSigns: ReadonlyMap<string, readonly Date[]>,
  now: Date,
  allowed = 20,
): { readonly lane: string; readonly minutes: number }[] {
  return [...lastSigns].flatMap(([lane, signs]) => {
    const last = Math.max(0, ...signs.map((sign) => sign.getTime()));
    const minutes = Math.floor((now.getTime() - last) / 60_000);
    return minutes >= allowed ? [{ lane, minutes }] : [];
  });
}
