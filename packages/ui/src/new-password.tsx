import { useId, useImperativeHandle, useRef, useState } from 'preact/hooks';
import type { Ref } from 'preact';
import { CheckRow } from './parts/index.ts';
import { useLanguage } from './text.tsx';

/** The longest a PDF can have, in bytes of UTF-8. */
const MAX_BYTES = 127;

type Problem = 'newPassword.empty' | 'newPassword.different' | 'newPassword.long';

export interface NewPasswordHandle {
  /** The password, once it is usable. Otherwise says why not, and goes to the field. */
  readonly take: () => string | undefined;
}

/**
 * Asks for a new password twice. It stays in the two fields and is read from them once, when the
 * work starts: neither this component nor the state of the tool ever holds it. The fields go away
 * with the options while the work runs, and the password with them.
 */
export function NewPassword({
  handle,
  problemWith,
}: {
  handle: Ref<NewPasswordHandle>;
  /** Says what is wrong with a password, for a tool that takes others than a PDF does. */
  problemWith?: (password: string) => string | undefined;
}) {
  const { t } = useLanguage();
  const id = useId();
  const first = useRef<HTMLInputElement>(null);
  const second = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<Problem>();
  const [ownProblem, setOwnProblem] = useState<string>();
  const [isShown, setIsShown] = useState(false);

  useImperativeHandle(handle, () => ({
    take() {
      const password = first.current?.value ?? '';
      const again = second.current?.value ?? '';
      const own = password === '' ? undefined : problemWith?.(password);
      setOwnProblem(own);
      if (own !== undefined) {
        first.current?.focus();
        return undefined;
      }
      const found = problemOf(password, again);
      setProblem(found);
      if (found === undefined) return password;
      (found === 'newPassword.different' ? second : first).current?.focus();
      return undefined;
    },
  }));

  const isWrong = problem !== undefined || ownProblem !== undefined;
  const field = (name: 'newPassword.label' | 'newPassword.again', ref: typeof first) => (
    // Not the "Field" of the parts: that one is given its value, and nothing here ever holds a password.
    <div class="part-field">
      <label for={`${id}-${name}`}>{t(name)}</label>
      <div class="part-field-box" data-wrong={isWrong || undefined}>
        <input
          ref={ref}
          id={`${id}-${name}`}
          {...(isShown ? ({ type: 'text' } as const) : ({ type: 'password' } as const))}
          dir="auto"
          autocomplete="off"
          autocapitalize="none"
          spellcheck={false}
          aria-invalid={isWrong}
          aria-describedby={`${id}-note`}
          onInput={() => {
            setProblem(undefined);
            setOwnProblem(undefined);
          }}
        />
      </div>
    </div>
  );
  return (
    <div class="new-password">
      {field('newPassword.label', first)}
      {field('newPassword.again', second)}
      <CheckRow label={t('newPassword.show')} isChecked={isShown} onChange={setIsShown} />
      <p id={`${id}-note`} class={isWrong ? 'problem' : 'hint'} aria-live="polite">
        {ownProblem ?? t(problem ?? 'newPassword.note')}
      </p>
    </div>
  );
}

function problemOf(password: string, again: string): Problem | undefined {
  if (password === '') return 'newPassword.empty';
  if (new TextEncoder().encode(password).length > MAX_BYTES) return 'newPassword.long';
  return password === again ? undefined : 'newPassword.different';
}
