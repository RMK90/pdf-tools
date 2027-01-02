import type { createSays, Translate } from '@pdf-tools/i18n/words';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Chips } from '../chips.tsx';
import { formatBytes } from '../format.ts';
import type { Adding, RefusedPages } from '../model.ts';
import type { PagePlace } from '../pages.ts';
import { PasswordPrompt } from '../password-prompt.tsx';
import { Parts, useLanguage } from '../text.tsx';

/** The sentences of the tool itself. */
export type Says = ReturnType<typeof createSays>;

interface Props {
  readonly says: Says;
  /** The page that is open, which the new ones go beside, and where it stands, from 1. */
  readonly page: number;
  readonly place: number;
  readonly adding: Adding | undefined;
  readonly onAdd: (what: readonly File[] | 'blank', place: PagePlace) => void;
  readonly onUnlock: (password: string | undefined) => void;
}

/** What to say about files whose pages were to come in: which one needs a password, and which stay out. */
export function AddNotes({ says, adding, onUnlock }: Pick<Props, 'says' | 'adding' | 'onUnlock'>) {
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
        <div class="page-panel-line">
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

/** Where new pages go, and what they come from. */
export function AddPages({ says, page, place, adding, onAdd, onUnlock }: Props) {
  const [side, setSide] = useState<PagePlace['side']>('after');
  const isBusy = adding?.isOpening === true || adding?.locked !== undefined;
  return (
    <div class="page-panel">
      <Chips
        label={says('addWhere')}
        value={side}
        onChange={setSide}
        chips={[
          { value: 'before', label: says('addBefore', { page: place }) },
          { value: 'after', label: says('addAfter', { page: place }) },
        ]}
      />
      <div class="page-tools">
        <button
          type="button"
          class="button"
          data-kind="plain"
          aria-disabled={isBusy}
          onClick={() => {
            if (!isBusy) onAdd('blank', { page, side });
          }}
        >
          {says('addBlank')}
        </button>
        <label class="button" data-kind="plain">
          {says('addFiles')}
          <input
            class="visually-hidden"
            type="file"
            accept="application/pdf,image/*"
            multiple
            aria-disabled={isBusy}
            onClick={(event) => {
              if (isBusy) event.preventDefault();
            }}
            onChange={({ currentTarget }) => {
              const files = [...(currentTarget.files ?? [])];
              // Otherwise, choosing the same file again would not count as a change.
              currentTarget.value = '';
              if (files.length > 0) onAdd(files, { page, side });
            }}
          />
        </label>
      </div>
      <AddNotes {...{ says, adding, onUnlock }} />
    </div>
  );
}

const reasonFor = (t: Translate, code: Extract<RefusedPages, { why: 'failed' }>['code']) =>
  code === 'not-loaded' ? t('tool.notStarted') : t(`error.${code}`);
