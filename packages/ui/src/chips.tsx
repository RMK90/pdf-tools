import { useId } from 'preact/hooks';
import { SegmentedChoice } from './parts/index.ts';

export interface Chip<Value extends string> {
  readonly value: Value;
  readonly label: string;
  /** Shown while it is the chosen one, and read out when it becomes that. */
  readonly hint?: string | undefined;
}

interface Props<Value extends string> {
  readonly label: string | undefined;
  readonly chips: readonly Chip<Value>[];
  /** None is chosen, where it is something else. */
  readonly value: Value | undefined;
  readonly onChange: (value: Value) => void;
}

/** More than these do not fit in one row of a phone, and a choice in one piece has one row. */
const MOST_IN_ONE_PIECE = 5;

/** One choice of a few short ones: its name, and the choices beside it. */
export function Chips<Value extends string>({ label, chips, value, onChange }: Props<Value>) {
  const id = useId();
  const hint = chips.find((chip) => chip.value === value)?.hint;
  return (
    <div class="chips">
      <span class="chips-label" aria-hidden="true">
        {label}
      </span>
      {chips.length <= MOST_IN_ONE_PIECE ? (
        <div class="choice-row">
          <SegmentedChoice label={label ?? ''} segments={chips} value={value} onChange={onChange} />
        </div>
      ) : (
        <div class="choice-row" role="radiogroup" aria-label={label}>
          {chips.map((chip) => (
            <label key={chip.value}>
              <input
                type="radio"
                name={id}
                value={chip.value}
                checked={chip.value === value}
                onChange={() => {
                  onChange(chip.value);
                }}
              />
              <span>{chip.label}</span>
            </label>
          ))}
        </div>
      )}
      {chips.some((chip) => chip.hint !== undefined) && (
        <p class="hint" aria-live="polite">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Choices of a place on a page: a small page with the places to click. Others stand beside it. */
export function PlacePicker<Value extends string>({ label, chips, value, onChange }: Props<Value>) {
  const id = useId();
  const partsOf = (place: string) => /^(top|middle|bottom)-(left|center|right)$/.exec(place);
  const radio = (chip: Chip<Value>) => {
    const isPlace = partsOf(chip.value) !== null;
    return (
      <label
        key={chip.value}
        {...(isPlace
          ? {
              title: chip.label,
              'data-row': partsOf(chip.value)?.[1],
              'data-column': partsOf(chip.value)?.[2],
            }
          : {})}
      >
        <input
          type="radio"
          name={`${id}-place`}
          value={chip.value}
          checked={chip.value === value}
          aria-label={isPlace ? chip.label : undefined}
          onChange={() => {
            onChange(chip.value);
          }}
        />
        <span>{!isPlace && chip.label}</span>
      </label>
    );
  };
  const others = chips.filter((chip) => partsOf(chip.value) === null);
  return (
    <div role="group" aria-labelledby={id} class="chips">
      <span id={id} class="chips-label">
        {label}
      </span>
      {others.length > 0 && <div class="choice-row">{others.map(radio)}</div>}
      <div class="place-page">{chips.filter((chip) => !others.includes(chip)).map(radio)}</div>
    </div>
  );
}
