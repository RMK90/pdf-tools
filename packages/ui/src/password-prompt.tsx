import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import type { FileState } from './model.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly name: string;
  readonly state: Extract<FileState, { type: 'locked' }>;
  readonly onSubmit: (password: string) => void;
}

/** Not a form: the frame is not allowed to submit any, and browsers would offer to save it. */
export function PasswordPrompt({ name, state: { reason, isWrong, isChecking }, onSubmit }: Props) {
  const { t, parts } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    if (!isWrong) return;
    input.current?.focus();
    input.current?.select();
  }, [isWrong]);

  const submit = () => {
    const { value } = input.current ?? {};
    if (value !== undefined && value !== '' && !isChecking) onSubmit(value);
  };
  return (
    <div class="password">
      <p id={`${id}-why`}>{t(`password.${reason}`)}</p>
      <label for={id}>
        <Parts of={parts('password.label', { name })} />
      </label>
      <div class="password-row">
        <input
          ref={input}
          id={id}
          class="text-input"
          type="password"
          dir="auto"
          autocomplete="off"
          aria-invalid={isWrong}
          aria-describedby={`${id}-why ${id}-note`}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.isComposing) submit();
          }}
        />
        <button type="button" class="button" data-kind="plain" onClick={submit}>
          {t('password.submit')}
        </button>
      </div>
      <p id={`${id}-note`} class={isWrong ? 'problem' : 'hint'} aria-live="polite">
        {t(isWrong ? 'password.wrong' : 'password.private')}
      </p>
    </div>
  );
}
