/**
 * Spreads files over as few ZIPs as can be found, each with at most "room". Gives their places in the list,
 * one ZIP after another. If the files fit as they follow each other, they stay so: 1 to 4, then 5 to 9.
 * Only where that takes more ZIPs, large files go first and small ones fill the gaps. Then each ZIP keeps
 * the order of the list, and the ZIPs come in the order of their first files. No file may be over "room".
 */
export function spread(weights: readonly number[], room: number): number[][] {
  const places = weights.map((_, at) => at);
  const weight = (at: number) => weights[at] ?? 0;
  const byWeight = places.toSorted((one, other) => weight(other) - weight(one) || one - other);
  const inOrder = filled(places, weight, room, true);
  const others = [filled(places, weight, room, false), filled(byWeight, weight, room, false)];
  const best = others.reduce((least, one) => (one.length < least.length ? one : least), inOrder);
  return best
    .map((zip) => zip.toSorted((one, other) => one - other))
    .toSorted(([one = 0], [other = 0]) => one - other);
}

/** Each goes into the first ZIP with room for it, or only into the last one. */
function filled(
  places: readonly number[],
  weight: (at: number) => number,
  room: number,
  onlyLast: boolean,
): number[][] {
  const zips: { readonly files: number[]; left: number }[] = [];
  for (const at of places) {
    const open = onlyLast ? zips.slice(-1) : zips;
    let zip = open.find(({ left }) => left >= weight(at));
    if (zip === undefined) {
      zip = { files: [], left: room };
      zips.push(zip);
    }
    zip.files.push(at);
    zip.left -= weight(at);
  }
  return zips.map(({ files }) => files);
}
