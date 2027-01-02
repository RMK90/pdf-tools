import type { FormInfo } from '@pdf-tools/pdf-core';
import { Banner } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { Says } from '../contract.ts';

interface Props {
  readonly says: Says;
  readonly form: FormInfo | undefined;
  /** How many fields can be filled in, on the pages that are left. */
  readonly count: number;
  readonly onNext: () => void;
  readonly onClose: () => void;
}

/** Says that the file has a form, and leads from field to field. Nothing for a file without one. */
export function FormBanner({ says, form, count, onNext, onClose }: Props) {
  const { t } = useLanguage();
  const close = { closeLabel: t('viewer.close'), onClose };
  if (form?.kind === 'xfa')
    return (
      <Banner icon="form" kind="warning" {...close}>
        {t('form.xfa')}
      </Banner>
    );
  if (form?.kind !== 'fields' || count === 0) return null;
  return (
    <Banner icon="form" {...close} action={{ label: says('formNext'), onPress: onNext }}>
      {says('formBanner', { count })}
    </Banner>
  );
}
