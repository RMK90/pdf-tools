import type { ToolLabels } from '@pdf-tools/i18n/words';
import type { OptionField } from '@pdf-tools/tools';
import { CheckRow, NumberField, SegmentedChoice } from '../parts/index.ts';
import { hasMarks, keepsNotes, type FinishState } from './finish-state.ts';
import type { Says } from './contract.ts';
import { NewPasswordField } from './frame/save.tsx';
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

interface Props {
  readonly state: FinishState;
  readonly parts: PartStates;
  /** The file has fields, whose answers can be made part of the page. */
  readonly hasForm: boolean;
  readonly words: FinishWords;
  readonly says: Says;
  /** What is typed as the new password. Never in the state. */
  readonly typed: { current: string };
  /** What is wrong with it. */
  readonly wrong: string | undefined;
  readonly onTyped: () => void;
  readonly onChange: (change: Partial<FinishState>) => void;
  readonly onPermanent: (isPermanent: boolean) => void;
}

/** What becomes of the file at the save: a password, a smaller file, without hidden data, with fixed answers. */
export function Finish(props: Props) {
  const { state, parts, hasForm, words, says, typed, wrong, onTyped, onChange, onPermanent } =
    props;
  const keeps = keepsNotes(state, parts);
  const { email, megabytes } = words.email.labels;
  const size = words.email.fields.find(({ name }) => name === 'megabytes');
  const limits = words.email.fields.flatMap((field) =>
    field.name === 'email' && field.type === 'choice'
      ? field.choices.filter((choice) => choice !== 'off')
      : [],
  );
  const hints = {
    same: undefined,
    smaller: says('finishSmallerHow'),
    email: says('finishEmailHow'),
  } as const;
  return (
    <div class="finish">
      <CheckRow
        label={says('finishPassword')}
        isChecked={state.isLocked}
        data-option="password"
        onChange={(isLocked) => {
          if (!isLocked) typed.current = '';
          onChange({ isLocked });
        }}
      >
        <NewPasswordField typed={typed} problem={wrong} onInput={onTyped} />
      </CheckRow>
      <div class="finish-size">
        <SegmentedChoice
          label={says('finishSize')}
          labelAt="above"
          isWide
          segments={[
            { value: 'same', label: says('finishSame') },
            { value: 'smaller', label: says('finishSmaller') },
            { value: 'email', label: says('finishEmail') },
          ]}
          value={state.size}
          hint={hints[state.size]}
          onChange={(chosen) => {
            onChange({ size: chosen });
          }}
        />
        {state.size === 'email' && (
          <>
            <SegmentedChoice
              label={megabytes?.label ?? ''}
              isWide
              segments={limits.map((value) => ({ value, label: email?.choices?.[value] ?? '' }))}
              value={state.email}
              onChange={(chosen) => {
                onChange({ email: chosen });
              }}
            />
            {state.email === 'other' && size?.type === 'number' && (
              <NumberField
                label={says('finishMegabytes')}
                labelAt="beside"
                isNarrow
                value={state.megabytes}
                {...{ min: size.min, max: size.max, isInteger: size.isInteger }}
                data-option="megabytes"
                onChange={(value) => {
                  onChange({ megabytes: value });
                }}
              />
            )}
          </>
        )}
      </div>
      <CheckRow
        label={says('finishHidden')}
        hint={
          parts.crop.crops.size > 0
            ? `${says('finishHiddenHow')} ${says('finishCropped')}`
            : says('finishHiddenHow')
        }
        isChecked={state.hidden}
        data-option="hidden"
        onChange={(hidden) => {
          onChange({ hidden, kept: [] });
        }}
      >
        <CheckRow
          label={says('finishNotes')}
          hint={
            keeps ? says('finishNotesStay') : hasMarks(parts) ? says('finishNotesGo') : undefined
          }
          isChecked={keeps}
          data-option="notes"
          onChange={(wanted) => {
            onChange({ keepsNotes: wanted });
          }}
        />
      </CheckRow>
      {hasForm && (
        <CheckRow
          label={says('permanent')}
          isChecked={parts.form.isPermanent}
          data-option="permanent"
          onChange={onPermanent}
        />
      )}
    </div>
  );
}
