import type { createSays, Translate } from '@pdf-tools/i18n/words';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { formatBytes } from '../format.ts';
import type { Adding, RefusedPages } from '../model.ts';
import { PasswordPrompt } from '../password-prompt.tsx';
import { Parts, useLanguage } from '../text.tsx';

/** The sentences of the tool itself. */
export type Says = ReturnType<typeof createSays>;

interface Props {
  readonly says: Says;
  readonly adding: Adding | undefined;
  readonly onUnlock: (password: string | undefined) => void;
}

/** What to say about files whose pages were to come in: which one needs a password, and which stay out. */
export function AddNotes({ says, adding, onUnlock }: Props) {
  const { t, parts, locale } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const { isOpening = false, locked, refused = [] } = adding ?? {};
  // The question comes on its own, and its answer takes the field away that had the focus.
  const asks = locked?.name;
  useLayoutEffect(() => {
    if (asks !== undefined) root.current?.querySelector<HTMLElement>('.password input')?.focus();
  }, [asks]);

  const reasonOf = (one: RefusedPages) => {
    if (one.why === 'limit') return t('files.tooLarge', { limit: formatBytes(locale, one.limit) });
    if (one.why === 'type') return <Parts of={parts('files.wrongType', { count: one.count })} />;
    return (
      <>
        <bdi>{one.name}</bdi>: {reasonFor(t, one.code)}
      </>
    );
  };
  return (
    <div class="add-notes" ref={root}>
      <p role="status" class="hint page-panel-line">
        {isOpening && locked === undefined && t('files.opening')}
      </p>
      {locked !== undefined && (
        <div class="page-panel-line add-locked">
          <PasswordPrompt key={locked.name} {...locked} onSubmit={onUnlock} />
          <button
            type="button"
            class="button"
            data-kind="plain"
            onClick={() => {
              onUnlock(undefined);
            }}
          >
            {says('addOut')}
          </button>
        </div>
      )}
      <div role="alert" class="page-panel-line">
        {refused.map((one, index) => (
          <p key={index} class="problem">
            {reasonOf(one)}
          </p>
        ))}
      </div>
    </div>
  );
}

const reasonFor = (t: Translate, code: Extract<RefusedPages, { why: 'failed' }>['code']) =>
  code === 'not-loaded' ? t('tool.notStarted') : t(`error.${code}`);
