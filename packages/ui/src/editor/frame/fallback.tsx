import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { IconButton } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';

interface Props {
  readonly of: string;
  readonly isPhone: boolean;
  readonly root: RefObject<HTMLElement | null>;
  readonly children: ComponentChildren;
}

/** The tools that the options of drawing know, by the names of the editor. */
const DRAWN: Readonly<Record<string, string>> = {
  ...{ draw: 'pen', shape: 'box', note: 'note', stamp: 'stamp', image: 'image', qr: 'code' },
};

/** The options of a part that has no `settings` or `sheet` yet. It goes once every part has them. */
export function Fallback({ of, isPhone, root, children }: Props) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(true);
  useLayoutEffect(() => {
    const value = DRAWN[of];
    if (value === undefined) return;
    root.current
      ?.querySelector<HTMLInputElement>(`.editor-strip .draw-tools input[value="${value}"]`)
      ?.click();
  }, []);
  useEffect(() => {
    if (!isPhone) return undefined;
    const onFocus = ({ target }: FocusEvent) => {
      // What is worked on lies on the page, which this covers on a phone.
      if (target instanceof Element && target.closest('.stage') !== null) setIsOpen(false);
    };
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('focusin', onFocus);
    };
  }, [isPhone]);
  if (!isOpen) return null;
  return (
    <div class="editor-strip" data-fallback={of}>
      {children}
      {isPhone && (
        <IconButton
          icon="close"
          label={t('viewer.close')}
          data-close=""
          onPress={() => {
            setIsOpen(false);
          }}
        />
      )}
    </div>
  );
}
