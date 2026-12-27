import type { FormField, FormInfo, FormValues } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import type { PagesState } from './pages.ts';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly form: FormInfo;
  /** What was entered so far, by the key of the field. */
  readonly values: FormValues;
  readonly onChange: (key: string, value: FormValues[string]) => void;
  readonly children: ComponentChildren;
}

/**
 * The fields of a form as controls of the browser, each where the page shows it. As high with fields
 * as without, on every page: the page around the tool sees the height, and must learn nothing.
 */
export function FormFill({ model, pages, form, values, onChange, children }: Props) {
  const { t } = useLanguage();
  const editable = form.fields.filter(({ isReadOnly }) => !isReadOnly);
  const withFields = [...new Set(editable.map(({ page }) => page))].sort((a, b) => a - b);
  const [page, setPage] = useState(withFields[0] ?? 0);
  if (form.kind !== 'fields') {
    return (
      <Workspace
        side={children}
        stage={
          <p class="notice" role="status">
            {t(form.kind === 'xfa' ? 'form.xfa' : 'form.none')}
          </p>
        }
      />
    );
  }
  const shape = pages.shapes[page] ?? { width: 1, height: 1 };
  const here = editable.filter((field) => field.page === page);
  const next = withFields.find((one) => one > page);
  return (
    <Workspace
      side={children}
      stage={
        <>
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            onPage={setPage}
            first={{ step: 'first.fill-form', isNeeded: Object.keys(values).length === 0 }}
          >
            {here.map((field, index) => (
              <Control
                // A field can be shown in several places, all with the same key.
                key={`${field.key}-${String(index)}`}
                field={field}
                value={values[field.key] ?? field.value}
                style={{
                  ...placeStyle(
                    {
                      x: field.box[0],
                      y: field.box[1],
                      width: field.box[2],
                      height: field.box[3],
                    },
                    shape,
                  ),
                  fontSize: `${String((textSize(field) / shape.width) * 100)}cqi`,
                }}
                onChange={(value) => {
                  onChange(field.key, value);
                }}
              />
            ))}
          </PageStage>
          <div class="form-next">
            {next !== undefined && (
              <button
                type="button"
                class="button"
                data-kind="plain"
                data-action="next-fields"
                onClick={() => {
                  setPage(next);
                }}
              >
                {t('form.next', { page: next + 1 })}
              </button>
            )}
            {here.length === 0 && <p class="hint">{t('form.noneHere')}</p>}
          </div>
        </>
      }
    />
  );
}

/** In points: what fits the field, and no larger than text usually is. */
function textSize({ box: [, , , height], ...field }: FormField): number {
  const isTall = (field.type === 'text' && field.isMultiline) || field.type === 'choice';
  return Math.max(6, Math.min(12, isTall ? 12 : height * 0.65));
}

interface ControlProps {
  readonly field: FormField;
  readonly value: FormValues[string];
  readonly style: Record<string, string>;
  readonly onChange: (value: FormValues[string]) => void;
}

function Control({ field, value, style, onChange }: ControlProps) {
  const common = {
    class: 'form-control',
    style,
    'data-field': field.name,
    required: field.isRequired,
    'aria-label': field.label,
  };
  switch (field.type) {
    case 'text': {
      const text = {
        ...common,
        dir: 'auto',
        maxLength: field.maxLength,
        value: String(value),
        onInput: (event: { readonly currentTarget: { readonly value: string } }) => {
          onChange(event.currentTarget.value);
        },
      } as const;
      if (field.isMultiline) return <textarea {...text} />;
      return field.isSecret ? (
        <input {...text} type="password" autocomplete="off" />
      ) : (
        <input {...text} type="text" autocomplete="off" />
      );
    }
    case 'check':
      return (
        <input
          {...common}
          type="checkbox"
          checked={value === field.option}
          onChange={({ currentTarget }) => {
            onChange(currentTarget.checked ? field.option : '');
          }}
        />
      );
    case 'radio':
      return (
        <input
          {...common}
          aria-label={`${field.label}: ${field.option}`}
          type="radio"
          name={field.key}
          checked={value === field.option}
          onChange={() => {
            onChange(field.option);
          }}
        />
      );
    case 'choice': {
      const chosen = [value].flat();
      return (
        <select
          {...common}
          dir="auto"
          multiple={field.isMultiple}
          onChange={({ currentTarget }) => {
            const values = Array.from(currentTarget.selectedOptions, (option) => option.value);
            onChange(values.filter((one) => one !== ''));
          }}
        >
          {/* So that nothing can be chosen, too. */}
          {!field.isMultiple && <option value="" selected={chosen.length === 0} />}
          {field.options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              selected={chosen.includes(option.value)}
            >
              {option.label}
            </option>
          ))}
        </select>
      );
    }
  }
}
