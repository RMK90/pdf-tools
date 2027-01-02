import { useId, useState } from 'preact/hooks';

interface Props {
  readonly label: string | undefined;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly isInteger: boolean;
  /** Taken when the field is left empty. */
  readonly whenEmpty: number;
  /** Also while it is typed, as far as what is typed is a number that can be taken. */
  readonly isLive?: boolean;
  /** Its label stands beside it. */
  readonly isInline?: boolean;
  /** Nothing is shown for 0, or what stands for it. */
  readonly isEmptyAtZero?: boolean;
  readonly placeholder?: number | undefined;
  readonly onChange: (value: number) => void;
}

/** A number with its label. A value outside the limits goes to the nearest one inside. */
export function NumberInput({
  label,
  value,
  min,
  max,
  isInteger,
  whenEmpty,
  isLive = false,
  isInline = false,
  isEmptyAtZero = false,
  placeholder,
  onChange,
}: Props) {
  const id = useId();
  /** What is being typed. Without it, anything drawn meanwhile would put the old value back. */
  const [draft, setDraft] = useState<string>();
  const shown = (of: number) => (isEmptyAtZero && of === 0 ? '' : String(of));
  return (
    <div class="number" data-inline={isInline || undefined}>
      <div class="part-field">
        <label for={id}>{label}</label>
        <div class="part-field-box">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={isInteger ? 1 : 'any'}
            placeholder={placeholder === undefined ? undefined : String(placeholder)}
            value={draft ?? shown(value)}
            onInput={({ currentTarget }) => {
              setDraft(currentTarget.value);
              const typed = currentTarget.valueAsNumber;
              const canBeTaken =
                typed >= min && typed <= max && (!isInteger || Number.isInteger(typed));
              const isCleared = isEmptyAtZero && currentTarget.value === '' && Number.isNaN(typed);
              if (isLive && isCleared) onChange(whenEmpty);
              else if (isLive && canBeTaken) onChange(typed);
            }}
            onChange={({ currentTarget }) => {
              const typed = currentTarget.valueAsNumber;
              const entered = isInteger ? Math.round(typed) : typed;
              const inside = Number.isNaN(entered)
                ? whenEmpty
                : Math.min(Math.max(entered, min), max);
              currentTarget.value = shown(inside);
              setDraft(undefined);
              onChange(inside);
            }}
          />
        </div>
      </div>
    </div>
  );
}
