import { useEffect, useRef } from 'preact/hooks';
import type { FileMarkKind } from '@pdf-tools/pdf-core';
import { PartIcon, type PartIconName } from '../../parts/index.ts';
import type { CommentsList, Says } from '../contract.ts';
import { MOST_COMMENTS, type Comment } from '../marks/all-marks.ts';
import { KIND_LABELS } from '../marks/use-marks.tsx';
import { Written } from '../marks/written.tsx';

const KIND_ICONS: Record<FileMarkKind, PartIconName> = {
  highlight: 'highlight',
  underline: 'underline',
  strike: 'strike',
  squiggle: 'underline',
  ink: 'draw',
  line: 'line',
  arrow: 'arrow',
  box: 'rectangle',
  oval: 'ellipse',
  note: 'note',
  stamp: 'stamp',
  shape: 'shape',
  text: 'text',
  caret: 'editText',
  file: 'folder',
  other: 'comments',
};

interface Props extends CommentsList {
  readonly says: Says;
  /** Where a page stands now, from 0. */
  readonly positionOf: (page: number) => number;
  /** In the narrow panel, where a card has room for a few words. */
  readonly isNarrow?: boolean;
}

/** Every mark and note as a card, by page and down each page. A press goes there. */
export function CommentCards({
  says,
  comments,
  isDone,
  selected,
  onGo,
  positionOf,
  isNarrow = false,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const isListed = comments.some(({ key }) => key === selected);
  useEffect(() => {
    // Chosen on the page, or here.
    if (isListed)
      root.current
        ?.querySelector('[aria-current="true"]')
        ?.closest('li')
        ?.scrollIntoView({ block: 'nearest' });
  }, [selected, isListed]);
  if (comments.length === 0)
    return (
      <p role="status" class="comment-none">
        {isDone ? says('commentsNone') : says('readerSearching')}
      </p>
    );
  return (
    <div ref={root} class="comment-cards" data-narrow={isNarrow || undefined} aria-busy={!isDone}>
      <ul>
        {comments.slice(0, MOST_COMMENTS).map((one) => (
          <li key={one.key}>
            <Card
              {...{ says, one, isNarrow }}
              page={positionOf(one.page) + 1}
              isChosen={one.key === selected}
              onGo={() => {
                onGo(one);
              }}
            />
          </li>
        ))}
      </ul>
      {comments.length > MOST_COMMENTS && (
        <p class="hint">{says('commentsSome', { count: MOST_COMMENTS })}</p>
      )}
    </div>
  );
}

interface CardProps {
  readonly says: Says;
  readonly one: Comment;
  /** Counted from 1. */
  readonly page: number;
  readonly isChosen: boolean;
  readonly isNarrow: boolean;
  readonly onGo: () => void;
}

function Card({ says, one, page, isChosen, isNarrow, onGo }: CardProps) {
  const { kind, text, replies, isHidden } = one;
  return (
    <div class="comment-card" data-chosen={isChosen || undefined}>
      <button type="button" data-comment={kind} aria-current={isChosen} onClick={onGo}>
        <span class="comment-head">
          <PartIcon name={KIND_ICONS[kind]} />
          <strong>{says('commentAt', { kind: says(KIND_LABELS[kind]), page })}</strong>
          {!isNarrow && <Written of={one} isNamed />}
        </span>
        {text !== '' && (
          <span class="comment-text" dir="auto">
            {text}
          </span>
        )}
        {isHidden && <span class="comment-hidden">{says('commentHidden')}</span>}
      </button>
      {!isNarrow && replies.length > 0 && (
        <div role="group" aria-label={says('commentReplies')} class="comment-replies">
          {replies.map((reply, at) => (
            <p key={at}>
              <Written of={reply} />
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
