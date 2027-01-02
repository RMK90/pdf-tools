import { useEffect, useRef } from 'preact/hooks';
import { AppBar, IconButton, Panel } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { CommentsPanelProps } from '../contract.ts';
import { CommentCards } from './comment-list.tsx';

/** Every mark and note, beside the page or over all of a phone (docs/tools/edit-pdf-pages.md, "Comments"). */
export function CommentsPanel({ says, isWide, positionOf, onClose, ...list }: CommentsPanelProps) {
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const hasAny = list.comments.length > 0;
  const hasFocus = useRef(false);
  useEffect(() => {
    // Once there is something to go to: the chosen one, the first one, or else the button that closes.
    if (hasFocus.current || (!list.isDone && !hasAny)) return;
    hasFocus.current = true;
    const find = (what: string) => root.current?.querySelector<HTMLElement>(what);
    (find('[aria-current="true"]') ?? find('[data-comment]') ?? find('button'))?.focus({
      preventScroll: true,
    });
  }, [list.isDone || hasAny]);
  const cards = <CommentCards {...{ says, positionOf, ...list }} />;
  return (
    <div
      ref={root}
      class="comments-panel"
      data-panel="comments"
      data-wide={isWide || undefined}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      {isWide ? (
        <Panel
          side="end"
          title={says('comments')}
          count={hasAny ? list.comments.length : undefined}
          closeLabel={t('viewer.close')}
          onClose={onClose}
        >
          {cards}
        </Panel>
      ) : (
        <>
          <AppBar label={says('comments')}>
            <IconButton
              icon="earlier"
              label={says('organiseBack')}
              data-close=""
              onPress={onClose}
            />
            <h2 class="organise-title">{says('comments')}</h2>
            {hasAny && <span class="comments-count">{list.comments.length}</span>}
          </AppBar>
          <div class="comments-all">{cards}</div>
        </>
      )}
    </div>
  );
}
