import { useId, useState } from 'preact/hooks';

interface Props {
  readonly label: string | undefined;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly isInteger: boolean;
  /** Taken when the field is left empty. */
  readonly whenEmpty: number;
  readonly onChange: (value: number) => void;
}

/** A number with its label. A value outside the limits goes to the nearest one inside. */
export function NumberInput({ label, value, min, max, isInteger, whenEmpty, onChange }: Props) {
  const id = useId();
  /** What is being typed. Without it, anything drawn meanwhile would put the old value back. */
  const [draft, setDraft] = useState<string>();
  return (
    <div class="number">
      <label for={id}>{label}</label>
      <input
        id={id}
        class="text-input"
        type="number"
        min={min}
        max={max}
        step={isInteger ? 1 : 'any'}
        value={draft ?? value}
        onInput={({ currentTarget }) => {
          setDraft(currentTarget.value);
        }}
        onChange={({ currentTarget }) => {
          const typed = currentTarget.valueAsNumber;
          const entered = isInteger ? Math.round(typed) : typed;
          const inside = Number.isNaN(entered) ? whenEmpty : Math.min(Math.max(entered, min), max);
          currentTarget.value = String(inside);
          setDraft(undefined);
          onChange(inside);
        }}
      />
    </div>
  );
}
