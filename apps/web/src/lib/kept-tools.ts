/**
 * The favourite tools of a person and the ones they used last. Only the names of tools, kept in this
 * browser and sent nowhere. The privacy page says so.
 */
export type Kept = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const FAVOURITES = 'favourites';
const RECENT = 'recent';
const MOST_RECENT = 4;

export const favourites = (storage: Kept): string[] => read(storage, FAVOURITES);
/** The latest first. Favourites are shown on their own, so they are not among them. */
export const recent = (storage: Kept): string[] => {
  const own = favourites(storage);
  return read(storage, RECENT).filter((id) => !own.includes(id));
};

export function toggleFavourite(storage: Kept, id: string): void {
  const own = favourites(storage);
  write(storage, FAVOURITES, own.includes(id) ? own.filter((one) => one !== id) : [...own, id]);
}

export function addRecent(storage: Kept, id: string): void {
  const others = read(storage, RECENT).filter((one) => one !== id);
  write(storage, RECENT, [id, ...others].slice(0, MOST_RECENT));
}

export function forgetRecent(storage: Kept): void {
  write(storage, RECENT, []);
}

/** What other scripts or older versions left there is never trusted. */
function read(storage: Kept, key: string): string[] {
  try {
    const ids: unknown = JSON.parse(storage.getItem(key) ?? '[]');
    return Array.isArray(ids)
      ? ids.filter(
          (id): id is string =>
            typeof id === 'string' && /^[a-z0-9-]{1,64}(?:\/[a-z0-9-]{1,64})?$/.test(id),
        )
      : [];
  } catch {
    return [];
  }
}

/** A browser that keeps nothing for sites works as before, without this. */
function write(storage: Kept, key: string, ids: readonly string[]): void {
  try {
    if (ids.length === 0) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(ids));
  } catch {
    // Storage is full, or not allowed.
  }
}

/** Undefined where a browser refuses even to look. */
export function browserStorage(): Kept | undefined {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
}
