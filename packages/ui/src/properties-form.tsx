import type { DocumentProperties } from '@pdf-tools/pdf-core';
import { Field } from './parts/index.ts';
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
  return (
    <div class="properties">
      {NAMES.map((name) => (
        <div class="number" key={name}>
          <Field
            label={t(`properties.${name}`)}
            data-property={name}
            maxLength={MAX_LENGTH}
            dir="auto"
            value={values[name]}
            onInput={(value) => {
              onChange({ ...values, [name]: value });
            }}
          />
        </div>
      ))}
    </div>
  );
}
