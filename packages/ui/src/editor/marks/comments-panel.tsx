import { useEffect, useRef } from 'preact/hooks';
import { Panel } from '../reader-panels.tsx';
import { MOST_COMMENTS, type Comment } from './all-marks.ts';
import { KIND_LABELS } from './use-marks.tsx';
import { Written } from './written.tsx';

interface Props {
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
  readonly comments: readonly Comment[];
  /** All pages were read. */
  readonly isDone: boolean;
  readonly selected: number | undefined;
  /** Where a page stands now, from 0. */
  readonly positionOf: (page: number) => number;
  readonly onGo: (to: Comment) => void;
  readonly onClose: () => void;
}

/** Every mark and note by page. A click goes there. */
export function CommentsPanel({
  says,
  comments,
  isDone,
  selected,
  positionOf,
  onGo,
  onClose,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const hasAny = comments.length > 0;
  useEffect(() => {
    if (!isDone && !hasAny) return;
    // The first one, or else the button that closes.
    const panel = root.current?.closest('.reader-panel');
    panel?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [isDone || hasAny]);
  const byPage = Map.groupBy(comments.slice(0, MOST_COMMENTS), ({ page }) => page);
  return (
    <Panel name="comments" label={says('comments')} onClose={onClose}>
      <div ref={root} class="reader-contents comments" aria-busy={!isDone}>
        {!hasAny && <p role="status">{isDone ? says('commentsNone') : says('readerSearching')}</p>}
        {Array.from(byPage, ([page, here]) => (
          <section key={page}>
            <h3>{says('commentPage', { page: positionOf(page) + 1 })}</h3>
            <ul>
              {here.map((one) => (
                <li key={one.key}>
                  <button
                    type="button"
                    data-comment={one.kind}
                    aria-current={one.key === selected}
                    onClick={() => {
                      onGo(one);
                    }}
                  >
                    <strong>{says(KIND_LABELS[one.kind])}</strong>
                    <Written of={one} />
                    {one.isHidden && <span class="hint">{says('commentHidden')}</span>}
                  </button>
                  {one.replies.length > 0 && (
                    <div role="group" aria-label={says('commentReplies')} class="mark-replies">
                      {one.replies.map((reply, at) => (
                        <p key={at}>
                          <Written of={reply} />
                        </p>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {comments.length > MOST_COMMENTS && (
          <p class="hint">{says('commentsSome', { count: MOST_COMMENTS })}</p>
        )}
      </div>
    </Panel>
  );
}
