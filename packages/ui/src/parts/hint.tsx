import { useEffect, useState } from 'preact/hooks';

/** What was shown since the page was opened. Kept nowhere else. */
const shown = new Set<string>();
/** In ms. */
export const HINT_TIME = 4000;

interface Props {
  /** What it is about, such as the name of a tool. Each is shown once in a visit. Undefined: none now. */
  readonly of: string | undefined;
  readonly text: string;
  /** Shown each time, for what is no explanation but an answer, such as "3 pages deleted". */
  readonly isEachTime?: boolean | undefined;
}

/**
 * One line over the lower part of the page that leaves by itself: after 4 seconds, or with the first press or key.
 * Nobody can press it. Leave it in place all the time and change `of`, so that screen readers read it out.
 * It stands at the lower edge of the nearest element with a position; `--hint-floor` lifts it over a bar.
 */
export function Hint({ of, text, isEachTime = false }: Props) {
  const [now, setNow] = useState<string>();
  useEffect(() => {
    if (of === undefined || (!isEachTime && shown.has(of))) {
      setNow(undefined);
      return undefined;
    }
    shown.add(of);
    setNow(of);
    const leave = () => {
      setNow(undefined);
    };
    const timer = window.setTimeout(leave, HINT_TIME);
    document.addEventListener('pointerdown', leave, { capture: true });
    document.addEventListener('keydown', leave, { capture: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', leave, { capture: true });
      document.removeEventListener('keydown', leave, { capture: true });
    };
  }, [of, isEachTime]);
  return (
    <div class="part-hint-room" role="status">
      {now !== undefined && now === of && (
        <span key={now} class="part-hint" data-hint={now}>
          {text}
        </span>
      )}
    </div>
  );
}

/** For tests, and for a file that is closed: every hint can come again. */
export function forgetHints(): void {
  shown.clear();
}
