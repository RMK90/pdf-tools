import type { Thing } from '@pdf-tools/pdf-core';
import { isolate } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatBytes } from '../../format.ts';
import { ToolIcon } from '../../icon.tsx';
import type { NextTools } from '../../job.tsx';
import type { JobState } from '../../model.ts';
import {
  Button,
  DropOrSheet,
  Field,
  PartIcon,
  SplitButton,
  type Place,
} from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { Says } from '../contract.ts';

/** The longest password that a PDF can have, in bytes of UTF-8. */
const MAX_BYTES = 127;

/** The name of the message that says what is wrong with a new password. */
export const passwordProblem = (
  password: string,
): 'newPassword.empty' | 'newPassword.long' | undefined =>
  password === ''
    ? 'newPassword.empty'
    : new TextEncoder().encode(password).length > MAX_BYTES
      ? 'newPassword.long'
      : undefined;

interface SaveButtonProps {
  readonly says: Says;
  readonly place: Place<HTMLDivElement>;
  readonly isPhone: boolean;
  readonly isBusy: boolean;
  readonly isOpen: boolean;
  /** How many choices are made for the save. */
  readonly count: number;
  /** Something would change. The button can be pressed in any case, and says what is missing. */
  readonly hasWork: boolean;
  readonly onSave: () => void;
  readonly onMore: () => void;
}

/** On a phone it opens the choices. Elsewhere it saves at once, and the arrow beside it opens them. */
export function SaveButton(props: SaveButtonProps) {
  const { says, place, isPhone, isBusy, isOpen, count, hasWork, onSave, onMore } = props;
  const more =
    count === 0 ? says('saveOptions') : `${says('saveOptions')}, ${says('finishCount', { count })}`;
  if (isPhone)
    return (
      <div ref={place} class="save-place" data-has-work={hasWork}>
        <Button
          kind="primary"
          isSlim
          isBusy={isBusy}
          data-action="save-sheet"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onPress={onMore}
        >
          {says('saveShort')}
        </Button>
      </div>
    );
  return (
    <div class="save-place" data-has-work={hasWork} data-count={count === 0 ? undefined : count}>
      <SplitButton
        icon="download"
        isSlim
        {...{ place, isBusy, isOpen }}
        moreLabel={more}
        onPress={onSave}
        onMore={onMore}
      >
        {says('saveShort')}
      </SplitButton>
    </div>
  );
}

interface BeforeSavingProps {
  readonly says: Says;
  readonly by: Place;
  /** The choices of "finish.tsx". */
  readonly children: ComponentChildren;
  readonly onSave: () => void;
  readonly onClose: () => void;
}

/** "Before saving": what becomes of the file, and the button that saves it. */
export function BeforeSaving({ says, by, children, onSave, onClose }: BeforeSavingProps) {
  const { t } = useLanguage();
  return (
    <DropOrSheet
      title={says('saveBefore')}
      {...{ by, onClose }}
      align="end"
      closeLabel={t('viewer.close')}
      foot={
        <>
          <Button
            kind="primary"
            isWide
            isLarge
            icon="download"
            data-action="start"
            onPress={onSave}
          >
            {says('saveNow')}
          </Button>
          <p class="save-note">{says('saveOriginal')}</p>
        </>
      }
    >
      {children}
    </DropOrSheet>
  );
}

interface NewPasswordFieldProps {
  /** What was typed. It lives in the field and here, until the choice is taken back or the file is closed. */
  readonly typed: { current: string };
  readonly problem: string | undefined;
  readonly onInput: () => void;
}

/** One field, which can be shown. The state of the editor never holds what is in it. */
export function NewPasswordField({ typed, problem, onInput }: NewPasswordFieldProps) {
  const { t } = useLanguage();
  const [value, setValue] = useState(typed.current);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (problem !== undefined) input.current?.focus();
  }, [problem]);
  return (
    <div class="save-password">
      <Field
        kind="password"
        label={t('newPassword.label')}
        place={input}
        value={value}
        problem={problem}
        hint={t('newPassword.note')}
        showLabel={t('newPassword.show')}
        autocomplete="off"
        data-option="new-password"
        onInput={(now) => {
          typed.current = now;
          setValue(now);
          onInput();
        }}
      />
    </div>
  );
}

type Done = Extract<JobState, { type: 'done' }>;

interface SavedProps {
  readonly says: Says;
  readonly by: Place;
  readonly job: Done;
  /** As the file is called now, without its ending. */
  readonly name: string;
  readonly next: NextTools;
  /** What was done with the file. */
  readonly children: ComponentChildren;
  readonly onClose: () => void;
}

/** What follows a save. The download begins by itself, and once more with the button. */
export function Saved({ says, by, job, name, next, children, onClose }: SavedProps) {
  const { locale, t } = useLanguage();
  const link = useRef<HTMLAnchorElement>(null);
  const file = `${name}.pdf`;
  useEffect(() => {
    link.current?.click();
  }, [job.url]);
  const offered = next.offered();
  return (
    <DropOrSheet
      title={says('saved')}
      {...{ by, onClose }}
      align="end"
      closeLabel={t('viewer.close')}
    >
      <div class="saved" data-result="">
        <p class="saved-file">
          <PartIcon name="check" />
          <bdi>{file}</bdi>
          <bdi class="hint">{formatBytes(locale, job.bytes)}</bdi>
        </p>
        {children}
        <a
          ref={link}
          class="part-button"
          data-kind="main"
          data-wide=""
          href={job.url}
          download={file}
          aria-label={t('result.download', { name: isolate(file) })}
        >
          <PartIcon name="download" />
          <span class="part-button-text">{says('saveAgain')}</span>
        </a>
        {offered.length > 0 && (
          <div class="saved-next" role="group" aria-label={t('result.next')}>
            <h3>{t('result.next')}</h3>
            {offered.map((tool) => (
              <button
                key={tool.id}
                type="button"
                class="part-button"
                data-kind="secondary"
                data-next={tool.id}
                onClick={() => {
                  next.open(tool.id);
                }}
              >
                {tool.icon !== undefined && <ToolIcon of={tool.icon} />}
                <span class="part-button-text">{tool.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </DropOrSheet>
  );
}

interface RefusedProps {
  readonly says: Says;
  readonly by: Place;
  readonly children: ComponentChildren;
  readonly onClose: () => void;
}

/** There is no file, and why. What was done is still there. */
export function Refused({ by, children, onClose }: RefusedProps) {
  const { t } = useLanguage();
  return (
    <DropOrSheet
      title={t('inspect.refused')}
      {...{ by, onClose }}
      align="end"
      closeLabel={t('viewer.close')}
      foot={
        <Button isWide data-action="back-to-work" onPress={onClose}>
          {t('viewer.close')}
        </Button>
      }
    >
      <div data-answer="finish">{children}</div>
    </DropOrSheet>
  );
}

/** While the file is made: over the pages, which wait. */
export function Saving({
  says,
  share,
  onCancel,
}: {
  readonly says: Says;
  readonly share: number;
  readonly onCancel: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div class="saving" role="status" data-saving="">
      <span>{says('saving')}</span>
      <progress class="progress" value={share} max={1} aria-label={says('saving')} />
      <Button isSlim data-action="cancel" onPress={onCancel}>
        {t('progress.cancel')}
      </Button>
    </div>
  );
}

export type KeepKinds = (kinds: readonly Thing[]) => void;
