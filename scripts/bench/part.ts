/** Every second case for "1/2" and the others for "2/2", so that cases that stand together are shared out. */
export function partOf(ids: readonly string[], part: string): string[] {
  const [, at, of] = (/^([1-9]\d*)\/([1-9]\d*)$/.exec(part) ?? []).map(Number);
  if (at === undefined || of === undefined || at > of) throw new Error(`No such part: "${part}"`);
  return ids.filter((_id, index) => index % of === at - 1);
}
