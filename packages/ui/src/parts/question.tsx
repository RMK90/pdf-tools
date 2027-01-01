import { useId, useRef } from 'preact/hooks';
import { Button } from './button.tsx';
import type { Children } from './common.ts';
import { useSurface } from './surface.ts';

interface Answer {
  readonly id: string;
  readonly label: string;
  readonly kind?: 'primary' | 'secondary' | 'danger' | undefined;
  readonly onPress: () => void;
}

interface Props {
  readonly title: string;
  readonly children?: Children;
  /** The one that changes nothing comes first and has the focus. */
  readonly answers: readonly Answer[];
  /** Escape: the same as the answer that changes nothing. */
  readonly onClose: () => void;
}

/** Asks before something is lost. In the middle of the window, and only an answer or Escape ends it. */
export function Question({ title, children, answers, onClose }: Props) {
  const id = useId();
  const own = useRef<HTMLDivElement>(null);
  useSurface({
    surface: own,
    onClose,
    keepsFocus: true,
    isFirm: true,
    first: () => own.current?.querySelector('button'),
  });
  return (
    <div class="part-question-room">
      <div class="part-backdrop" />
      <div
        ref={own}
        class="part-question"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={children === undefined ? undefined : `${id}-text`}
        tabIndex={-1}
        data-ground="light"
      >
        <h2 id={`${id}-title`}>{title}</h2>
        {children !== undefined && <div id={`${id}-text`}>{children}</div>}
        <div class="part-answers">
          {answers.map((answer) => (
            <Button
              key={answer.id}
              kind={answer.kind}
              data-answer={answer.id}
              onPress={answer.onPress}
            >
              {answer.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
