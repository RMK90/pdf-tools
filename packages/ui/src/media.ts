import { useEffect, useState } from 'preact/hooks';

/** Whether a media query holds now, also when that changes. */
export function useMedia(query: string): boolean {
  const [holds, setHolds] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const change = () => {
      setHolds(media.matches);
    };
    change();
    media.addEventListener('change', change);
    return () => {
      media.removeEventListener('change', change);
    };
  }, [query]);
  return holds;
}

/** Whether the options stand beside the page, as in workspace.css. */
export const useIsBeside = (): boolean => useMedia('(width >= 48rem)');
