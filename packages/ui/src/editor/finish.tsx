import type { ToolLabels } from '@pdf-tools/i18n/words';
import type { OptionField } from '@pdf-tools/tools';
import type { Ref } from 'preact';
import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/hooks';
import { Chips } from '../chips.tsx';
import { NewPassword, type NewPasswordHandle } from '../new-password.tsx';
import { OptionsPanel } from '../options-panel.tsx';
import { useLanguage } from '../text.tsx';
import { countOf, hasMarks, keepsNotes, type FinishState } from './finish-state.ts';
import type { PartStates } from './parts.ts';

/** Words of other tools, which do the same work and so say the same. */
export interface FinishWords {
  /** The sizes of an email, as the tool that makes a ZIP has them. */
  readonly email: {
    readonly fields: readonly OptionField[];
    readonly labels: ToolLabels['options'];
  };
  /** The kinds of hidden data, as the tool that finds them names them. */
  readonly kinds: ToolLabels['options'];
}

export interface FinishHandle {
  /** The password that was typed. Without a usable one it says why, and goes to the field. */
  readonly take: () => string | undefined;
}

interface Props {
  readonly handle: Ref<FinishHandle>;
  readonly state: FinishState;
  readonly parts: PartStates;
  readonly onChange: (change: Partial<FinishState>) => void;
  readonly words: FinishWords;
  readonly says: (name: string, values?: Readonly<Record<string, string | number>>) => string;
  /** The password is needed again, and the place to type it was gone. */
  readonly isAsked: boolean;
}

/**
 * "More options" at the save: a password, a smaller file, without hidden data. Folded away, and over the page when
 * it is open, so that nothing moves and the main button stays in view.
 */
export function Finish({ handle, state, parts, onChange, words, says, isAsked }: Props) {
  const { t } = useLanguage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const password = useRef<NewPasswordHandle>(null);
  const [isOpen, setIsOpen] = useState(isAsked);
  /** Something in it is missing, and gets the focus once it is there to be seen. */
  const [asks, setAsks] = useState(isAsked);
  useImperativeHandle(handle, () => ({
    take() {
      const typed = password.current?.take();
      if (typed === undefined) {
        setIsOpen(true);
        setAsks(true);
      }
      return typed;
    },
  }));
  useLayoutEffect(() => {
    if (!asks || !isOpen) return;
    setAsks(false);
    // Only now can the field take the focus. What is wrong with it is the same as before.
    password.current?.take();
  }, [asks, isOpen]);
  useEffect(() => {
    if (!isOpen) return undefined;
    const onPress = ({ target }: PointerEvent) => {
      // The main button belongs to it, and what is missing may be said here.
      if (!(target instanceof Element) || target.closest('.start') === null) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPress, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPress, { capture: true });
    };
  }, [isOpen]);

  const count = countOf(state);
  const keeps = keepsNotes(state, parts);
  const isCropped = parts.crop.crops.size > 0;
  const { email, megabytes } = words.email.labels;
  const limits = words.email.fields.flatMap((field) =>
    field.name === 'email' && field.type === 'choice'
      ? field.choices.filter((choice) => choice !== 'off')
      : [],
  );
  return (
    <div
      ref={root}
      class="finish"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return;
        event.stopPropagation();
        setIsOpen(false);
        root.current?.querySelector<HTMLElement>('[data-action=finish]')?.focus();
      }}
    >
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-action="finish"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        {t('options.more')}
        {count > 0 && (
          <>
            <span class="finish-count" aria-hidden="true">
              {count}
            </span>
            <span class="visually-hidden">{says('finishCount', { count })}</span>
          </>
        )}
      </button>
      {/* Hidden and not gone, or a password that was typed would be. */}
      <div
        id={id}
        class="finish-panel"
        role="group"
        aria-label={t('options.more')}
        hidden={!isOpen}
      >
        <label class="choice">
          <input
            type="checkbox"
            data-option="password"
            checked={state.isLocked}
            onChange={({ currentTarget: { checked: isLocked } }) => {
              onChange({ isLocked });
            }}
          />
          {says('finishPassword')}
        </label>
        {state.isLocked && <NewPassword handle={password} />}
        <Chips
          label={says('finishSize')}
          chips={[
            { value: 'same', label: says('finishSame') },
            {
              ...{ value: 'smaller', label: says('finishSmaller') },
              hint: says('finishSmallerHow'),
            },
            { value: 'email', label: email?.label ?? '', hint: says('finishEmailHow') },
          ]}
          value={state.size}
          onChange={(size) => {
            onChange({ size });
          }}
        />
        {state.size === 'email' && (
          <div class="finish-email">
            <Chips
              label={megabytes?.label}
              chips={limits.map((value) => ({ value, label: email?.choices?.[value] ?? '' }))}
              value={state.email}
              onChange={(chosen) => {
                onChange({ email: chosen });
              }}
            />
            {state.email === 'other' && (
              <OptionsPanel
                fields={megabytesField(words.email.fields)}
                labels={{ megabytes: { label: says('finishMegabytes') } }}
                values={{ email: state.email, megabytes: state.megabytes }}
                onChange={(_, value) => {
                  onChange({ megabytes: Number(value) });
                }}
              />
            )}
          </div>
        )}
        <label class="choice">
          <input
            type="checkbox"
            data-option="hidden"
            checked={state.hidden}
            aria-describedby={`${id}-hidden`}
            onChange={({ currentTarget: { checked: hidden } }) => {
              onChange({ hidden, kept: [] });
            }}
          />
          {says('finishHidden')}
        </label>
        <p id={`${id}-hidden`} class="hint choice-hint">
          {says('finishHiddenHow')} {isCropped && says('finishCropped')}
        </p>
        {state.hidden && (
          <div class="finish-notes">
            <label class="choice">
              <input
                type="checkbox"
                data-option="notes"
                checked={keeps}
                aria-describedby={`${id}-notes`}
                onChange={({ currentTarget: { checked } }) => {
                  onChange({ keepsNotes: checked });
                }}
              />
              {says('finishNotes')}
            </label>
            <p
              id={`${id}-notes`}
              class={!keeps && hasMarks(parts) ? 'problem choice-hint' : 'hint choice-hint'}
              aria-live="polite"
            >
              {keeps ? says('finishNotesStay') : hasMarks(parts) ? says('finishNotesGo') : ''}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Folded away in the tool it comes from. Here it was just asked for. */
function megabytesField(fields: readonly OptionField[]): readonly OptionField[] {
  return fields.flatMap((field) => {
    if (field.name !== 'megabytes') return [];
    const { isExtra: _, ...shown } = field;
    return [shown];
  });
}
