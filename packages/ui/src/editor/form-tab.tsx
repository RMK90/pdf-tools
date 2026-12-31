import type { FormInfo } from '@pdf-tools/pdf-core';
import type { PagesState } from '../pages.ts';
import { useFormFields } from '../form-fill.tsx';
import { answer, settleForm, type FormState } from '../form-state.ts';
import type { StageView } from '../stage-view.ts';
import { useLanguage } from '../text.tsx';

interface Props {
  readonly pages: PagesState;
  readonly form: FormInfo | undefined;
  readonly state: FormState;
  readonly onChange: (by: (before: FormState) => FormState) => void;
  readonly onPage: (page: number) => void;
  readonly positionOf: (page: number) => number;
  /** A field has the focus, whichever tab is open. */
  readonly onEnter: () => void;
  /** A click beside all fields. */
  readonly onBeside: NonNullable<StageView['onBlank']>;
  readonly says: Record<'how' | 'none' | 'keys', string>;
}

/** The fields of the file, on the same page as everything else. */
export function useFormTab({
  pages,
  form,
  state,
  onChange,
  onPage,
  positionOf,
  onEnter,
  onBeside,
  says,
}: Props): StageView {
  const { t } = useLanguage();
  const { options, over, still, first } = useFormFields({
    ...{ pages, form, page: state.page, values: state.values, onPage, positionOf },
    onAnswer: (field, value) => {
      onChange((before) => answer(before, field, value));
    },
    asTab: {
      onEnter,
      onLeave: () => {
        onChange(settleForm);
      },
    },
  });
  if (form?.kind !== 'fields') {
    return {
      options: <p role="status">{form?.kind === 'xfa' ? t('form.xfa') : says.none}</p>,
      onBlank: onBeside,
    };
  }
  return {
    options: (
      <>
        <p class="hint">{says.how}</p>
        {options}
      </>
    ),
    over,
    ...(still === undefined ? {} : { still }),
    onBlank: onBeside,
    ...(first === undefined ? {} : { first }),
    help: says.keys,
  };
}
