import type { MessageKey } from '@pdf-tools/i18n/words';
import { useLanguage } from './text.tsx';

export type FirstStepKey = Extract<MessageKey, `first.${string}`>;

export interface FirstStepProps {
  readonly step?: FirstStepKey;
  /** In place of a step, for words that are not among the messages. */
  readonly text?: string;
  /** Until the first action. The line keeps its room afterwards, so that nothing below it moves. */
  readonly isNeeded: boolean;
}

/** Names the first action, directly above what it is done to. */
export function FirstStep({ step, text, isNeeded }: FirstStepProps) {
  const { t } = useLanguage();
  return (
    <p class="first-step" data-needed={isNeeded}>
      {step === undefined ? text : t(step)}
    </p>
  );
}
