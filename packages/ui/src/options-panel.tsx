import type { OptionLabels, ToolLabels } from '@pdf-tools/i18n';
import type { OptionField } from '@pdf-tools/tools';
import { useId } from 'preact/hooks';
import type { OptionValues } from './model.ts';
import { NumberInput } from './number-input.tsx';
import { useLanguage } from './text.tsx';
import { Fold } from './workspace.tsx';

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
  const shown = fields.filter(
    ({ shownWhen }) =>
      shownWhen === undefined || [shownWhen.is].flat().includes(String(values[shownWhen.option])),
  );
  const controls = (some: readonly OptionField[]) =>
    some.map((field) => (
      <Field
        key={field.name}
        field={field}
        labels={labels[field.name]}
        value={values[field.name] ?? field.default}
        onChange={(value) => {
          onChange(field.name, value);
        }}
      />
    ));
  const extra = shown.filter(({ isExtra }) => isExtra === true);
  return (
    <section class="options" aria-label={t('options.title')}>
      {controls(shown.filter(({ isExtra }) => isExtra !== true))}
      {extra.length > 0 && (
        <Fold name="more" title={t('options.more')}>
          {controls(extra)}
        </Fold>
      )}
    </section>
  );
}

/** A choice in one row of small buttons, which can be moved sideways where it does not fit. */
export function ChoiceRow({ field, labels, value, onChange }: FieldProps) {
  const id = useId();
  if (field.type !== 'choice') return null;
  return (
    <fieldset class="choice-row">
      <legend class="visually-hidden">{labels?.label}</legend>
      {field.choices.map((choice) => (
        <label key={choice}>
          <input
            type="radio"
            name={id}
            value={choice}
            checked={choice === value}
            onChange={() => {
              onChange(choice);
            }}
          />
          <span>{labels?.choices?.[choice]}</span>
        </label>
      ))}
    </fieldset>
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
      <fieldset data-places={isPlace(field.choices) ? true : undefined}>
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
                  value={choice}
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
  if (field.type === 'text' || field.type === 'colour') {
    const common = {
      id,
      value: String(value),
      onInput: ({ currentTarget }: { readonly currentTarget: { readonly value: string } }) => {
        onChange(currentTarget.value);
      },
    };
    return (
      <div class="number">
        <label for={id}>{labels?.label}</label>
        {field.type === 'colour' ? (
          <input {...common} class="colour-input" type="color" />
        ) : (
          <input
            {...common}
            class="text-input"
            type="text"
            dir="auto"
            autocomplete="off"
            maxLength={field.maxLength}
          />
        )}
      </div>
    );
  }
  const { min, max, isInteger } = field;
  return (
    <NumberInput
      label={labels?.label}
      value={Number(value)}
      min={min}
      max={max}
      isInteger={isInteger}
      whenEmpty={field.default}
      onChange={onChange}
    />
  );
}

/** Choices of a place on a page are laid out like one. */
const isPlace = (choices: readonly string[]) => choices.includes('top-left');
