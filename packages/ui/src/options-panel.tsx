import type { OptionLabels, ToolLabels } from '@pdf-tools/i18n';
import type { OptionField } from '@pdf-tools/tools';
import { useId, useState } from 'preact/hooks';
import type { OptionValues } from './model.ts';
import { useLanguage } from './text.tsx';

interface Props {
  /** Made from the options schema of the tool, see packages/tools/src/fields.ts. */
  readonly fields: readonly OptionField[];
  readonly labels: ToolLabels['options'];
  readonly values: OptionValues;
  /** One option at a time: two can change before the panel is drawn again. */
  readonly onChange: (name: string, value: OptionValues[string]) => void;
}

export const defaultsOf = (fields: readonly OptionField[]): OptionValues =>
  Object.fromEntries(fields.map((field) => [field.name, field.default]));

export function OptionsPanel({ fields, labels, values, onChange }: Props) {
  const { t } = useLanguage();
  if (fields.length === 0) return null;
  return (
    <section class="options" aria-label={t('options.title')}>
      {fields
        .filter(
          ({ shownWhen }) => shownWhen === undefined || values[shownWhen.option] === shownWhen.is,
        )
        .map((field) => (
          <Field
            key={field.name}
            field={field}
            labels={labels[field.name]}
            value={values[field.name] ?? field.default}
            onChange={(value) => {
              onChange(field.name, value);
            }}
          />
        ))}
    </section>
  );
}

interface FieldProps {
  readonly field: OptionField;
  readonly labels: OptionLabels | undefined;
  readonly value: string | number | boolean;
  readonly onChange: (value: string | number | boolean) => void;
}

function Field({ field, labels, value, onChange }: FieldProps) {
  const id = useId();
  if (field.type === 'choice') {
    return (
      <fieldset>
        <legend>{labels?.label}</legend>
        {field.choices.map((choice) => {
          const hint = labels?.hints?.[choice];
          const hintId = `${id}-${choice}`;
          return (
            <div key={choice} class="choice-item">
              <label class="choice">
                <input
                  type="radio"
                  name={id}
                  checked={choice === value}
                  aria-describedby={hint === undefined ? undefined : hintId}
                  onChange={() => {
                    onChange(choice);
                  }}
                />
                {labels?.choices?.[choice]}
              </label>
              {hint !== undefined && (
                <p id={hintId} class="hint choice-hint">
                  {hint}
                </p>
              )}
            </div>
          );
        })}
      </fieldset>
    );
  }
  if (field.type === 'toggle') {
    return (
      <label class="choice">
        <input
          type="checkbox"
          checked={value === true}
          onChange={({ currentTarget }) => {
            onChange(currentTarget.checked);
          }}
        />
        {labels?.label}
      </label>
    );
  }
  return (
    <NumberField field={field} label={labels?.label} value={Number(value)} onChange={onChange} />
  );
}

interface NumberFieldProps {
  readonly field: Extract<OptionField, { type: 'number' }>;
  readonly label: string | undefined;
  readonly value: number;
  readonly onChange: (value: number) => void;
}

function NumberField({ field, label, value, onChange }: NumberFieldProps) {
  const id = useId();
  const { min, max, isInteger } = field;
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
          // A value outside the limits goes to the nearest one inside.
          const entered = currentTarget.valueAsNumber;
          const inside = Number.isNaN(entered)
            ? field.default
            : Math.min(Math.max(entered, min), max);
          const result = isInteger ? Math.round(inside) : inside;
          currentTarget.value = String(result);
          setDraft(undefined);
          onChange(result);
        }}
      />
    </div>
  );
}
