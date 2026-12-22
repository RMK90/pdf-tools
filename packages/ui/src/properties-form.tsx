import type { DocumentProperties } from '@pdf-tools/pdf-core';
import { useId } from 'preact/hooks';
import { useLanguage } from './text.tsx';

interface Props {
  readonly values: DocumentProperties;
  readonly onChange: (values: DocumentProperties) => void;
}

const NAMES = ['title', 'author', 'subject', 'keywords'] as const;
const MAX_LENGTH = 1000;

/** What the document says about itself. As high for empty properties as for long ones. */
export function PropertiesForm({ values, onChange }: Props) {
  const { t } = useLanguage();
  const id = useId();
  return (
    <div class="properties">
      {NAMES.map((name) => (
        <div class="number" key={name}>
          <label for={`${id}-${name}`}>{t(`properties.${name}`)}</label>
          <input
            id={`${id}-${name}`}
            class="text-input"
            type="text"
            dir="auto"
            autocomplete="off"
            data-property={name}
            maxLength={MAX_LENGTH}
            value={values[name]}
            onInput={({ currentTarget }) => {
              onChange({ ...values, [name]: currentTarget.value });
            }}
          />
        </div>
      ))}
    </div>
  );
}
