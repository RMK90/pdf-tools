import type { Ref } from 'preact';
import { useId, useImperativeHandle, useLayoutEffect, useRef } from 'preact/hooks';
import type { FileState } from './model.ts';
import { Parts, useLanguage } from './text.tsx';

export interface PasswordPromptHandle {
  /** Does what Enter does, or goes to the field while that is empty. */
  submit: () => void;
}

interface Props {
  readonly name: string;
  readonly state: Extract<FileState, { type: 'locked' }>;
  readonly onSubmit: (password: string) => void;
  /** For the main button of a tool that does nothing but unlock. It then has none of its own. */
  readonly handle?: Ref<PasswordPromptHandle> | undefined;
}

/** Not a form: the frame is not allowed to submit any, and browsers would offer to save it. */
export function PasswordPrompt({ name, state: { isWrong, isChecking }, onSubmit, handle }: Props) {
  const { t, parts } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    if (!isWrong) return;
    input.current?.focus();
    input.current?.select();
  }, [isWrong]);

  const submit = () => {
    const { value = '' } = input.current ?? {};
    if (value === '') input.current?.focus();
    else if (!isChecking) onSubmit(value);
  };
  useImperativeHandle(handle, () => ({ submit }));
  return (
    <div class="password">
      <p id={`${id}-why`}>{t('password.locked')}</p>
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
        {handle === undefined && (
          <button type="button" class="button" data-kind="plain" onClick={submit}>
            {t('password.submit')}
          </button>
        )}
      </div>
      <p id={`${id}-note`} class={isWrong ? 'problem' : 'hint'} aria-live="polite">
        {t(isWrong ? 'password.wrong' : 'password.private')}
      </p>
    </div>
  );
}
