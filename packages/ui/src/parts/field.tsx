import { useId, useState } from 'preact/hooks';
import type { Children, Extra, Ground, Place } from './common.ts';
import { PartIcon } from './icon.tsx';

interface Common extends Extra {
  readonly label: string;
  /** Above it, beside it, or for screen readers alone. */
  readonly labelAt?: 'above' | 'beside' | 'hidden' | undefined;
  readonly on?: Ground | undefined;
  /** One line below it. */
  readonly hint?: Children;
  /** What is wrong with what was typed. Read out at once. */
  readonly problem?: string | undefined;
  readonly isOff?: boolean | undefined;
  readonly id?: string | undefined;
  readonly place?: Place<HTMLInputElement> | undefined;
  /** Enter in the field. */
  readonly onEnter?: (() => void) | undefined;
}

export interface FieldProps extends Common {
  readonly kind?: 'text' | 'search' | 'url' | 'password' | undefined;
  readonly value: string;
  readonly onInput: (value: string) => void;
  readonly placeholder?: string | undefined;
  /** "auto" for what someone writes in any language, "ltr" for an address. */
  readonly dir?: 'auto' | 'ltr' | 'rtl' | undefined;
  readonly maxLength?: number | undefined;
  readonly autocomplete?: 'off' | 'new-password' | 'current-password' | undefined;
  /** For a password: the names of the button that shows it and hides it again. */
  readonly showLabel?: string | undefined;
  readonly hideLabel?: string | undefined;
  /** At its end, inside of its edge: a unit, a button. */
  readonly end?: Children;
}

function Around({
  id,
  label,
  labelAt = 'above',
  on,
  hint,
  problem,
  isOff,
  isNarrow,
  children,
}: Pick<Common, 'label' | 'labelAt' | 'on' | 'hint' | 'problem' | 'isOff'> & {
  readonly id: string;
  readonly isNarrow?: boolean;
  readonly children: Children;
}) {
  return (
    <div
      class="part-field"
      data-label-at={labelAt}
      data-ground={on}
      data-off={isOff === true || undefined}
      data-narrow={isNarrow === true || undefined}
    >
      <label for={id} class={labelAt === 'hidden' ? 'part-unseen' : undefined}>
        {label}
      </label>
      <div class="part-field-box" data-wrong={problem !== undefined || undefined}>
        {children}
      </div>
      {hint !== undefined && (
        <div id={`${id}-hint`} class="part-field-hint">
          {hint}
        </div>
      )}
      {/* There from the start, so that what comes into it is read out. */}
      <div id={`${id}-problem`} class="part-field-problem" role="alert">
        {problem}
      </div>
    </div>
  );
}

const describes = (id: string, { hint, problem }: Pick<Common, 'hint' | 'problem'>) =>
  [hint !== undefined && `${id}-hint`, problem !== undefined && `${id}-problem`]
    .filter((one) => one !== false)
    .join(' ') || undefined;

const onEnterOf = (onEnter: (() => void) | undefined) => (event: KeyboardEvent) => {
  if (event.key !== 'Enter' || onEnter === undefined || event.isComposing) return;
  event.preventDefault();
  onEnter();
};

/** A line to type. Phones get 16 px, or Safari would zoom the page. */
export function Field({
  kind = 'text',
  label,
  labelAt,
  on,
  hint,
  problem,
  isOff,
  id: given,
  place,
  onEnter,
  value,
  onInput,
  autocomplete = 'off',
  showLabel,
  hideLabel,
  end,
  ...rest
}: FieldProps) {
  const made = useId();
  const id = given ?? made;
  const [isSeen, setIsSeen] = useState(false);
  // Preact has a type for each kind of field, and none for one of several.
  const type = (kind === 'password' && isSeen ? 'text' : kind) as 'text';
  const hasEye = kind === 'password' && showLabel !== undefined;
  return (
    <Around {...{ id, label, labelAt, on, hint, problem, isOff }}>
      <input
        {...rest}
        ref={place ?? null}
        id={id}
        type={type}
        value={value}
        autocomplete={autocomplete}
        spellcheck={kind === 'text'}
        disabled={isOff === true}
        aria-invalid={problem !== undefined || undefined}
        aria-describedby={describes(id, { hint, problem })}
        onInput={({ currentTarget }) => {
          onInput(currentTarget.value);
        }}
        onKeyDown={onEnterOf(onEnter)}
      />
      {end}
      {hasEye && (
        <button
          type="button"
          class="part-eye"
          data-eye=""
          disabled={isOff === true}
          aria-label={isSeen ? (hideLabel ?? showLabel) : showLabel}
          title={isSeen ? (hideLabel ?? showLabel) : showLabel}
          aria-controls={id}
          onClick={() => {
            setIsSeen(!isSeen);
          }}
        >
          <PartIcon name={isSeen ? 'hide' : 'show'} />
        </button>
      )}
    </Around>
  );
}

export interface NumberFieldProps extends Common {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  /** Whole numbers only, which is usual. */
  readonly isInteger?: boolean | undefined;
  /** At its end: "pt". */
  readonly unit?: string | undefined;
  /** As wide as a few digits, in the middle of a bar. */
  readonly isNarrow?: boolean | undefined;
  /** Once it is left or Enter is pressed. What is outside of the limits goes to the nearest one. */
  readonly onChange: (value: number) => void;
}

/** A number to type, or to change with the arrow keys. Empty or no number: the value from before stays. */
export function NumberField({
  label,
  labelAt,
  on,
  hint,
  problem,
  isOff,
  id: given,
  place,
  onEnter,
  value,
  min,
  max,
  isInteger = true,
  unit,
  isNarrow,
  onChange,
  ...rest
}: NumberFieldProps) {
  const made = useId();
  const id = given ?? made;
  /** What is being typed. */
  const [draft, setDraft] = useState<string>();
  const take = (input: HTMLInputElement) => {
    const typed = input.valueAsNumber;
    const entered = Number.isNaN(typed) ? value : isInteger ? Math.round(typed) : typed;
    const inside = Math.min(Math.max(entered, min), max);
    setDraft(undefined);
    input.value = String(inside);
    if (inside !== value) onChange(inside);
  };
  return (
    <Around {...{ id, label, labelAt, on, hint, problem, isOff, isNarrow: isNarrow === true }}>
      <input
        {...rest}
        ref={place ?? null}
        id={id}
        type="number"
        inputMode={isInteger ? 'numeric' : 'decimal'}
        min={min}
        max={max}
        step={isInteger ? 1 : 'any'}
        value={draft ?? String(value)}
        disabled={isOff === true}
        aria-invalid={problem !== undefined || undefined}
        aria-describedby={describes(id, { hint, problem })}
        onInput={({ currentTarget }) => {
          setDraft(currentTarget.value);
        }}
        onChange={({ currentTarget }) => {
          take(currentTarget);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          take(event.currentTarget);
          onEnter?.();
        }}
        onFocus={({ currentTarget }) => {
          currentTarget.select();
        }}
      />
      {unit !== undefined && <span class="part-unit">{unit}</span>}
    </Around>
  );
}
