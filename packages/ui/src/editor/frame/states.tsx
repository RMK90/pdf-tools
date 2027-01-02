import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { FileEntry } from '../../model.ts';
import { AppBar, Button, PartIcon, type PartIconName } from '../../parts/index.ts';
import { PasswordPrompt } from '../../password-prompt.tsx';
import { useLanguage } from '../../text.tsx';
import type { Says } from '../contract.ts';
import { BackButton, FileMenu, HomeButton } from './file-menu.tsx';

interface Props {
  readonly says: Says;
  readonly file: FileEntry;
  /** More than is comfortable on this device. */
  readonly isLarge: boolean;
  readonly isPhone: boolean;
  readonly onUnlock: (password: string) => void;
  readonly onRetry: () => void;
  readonly onHome: () => void;
  readonly onOther: () => void;
  readonly onClose: () => void;
}

/** The window of the editor while there are no pages to show: the file opens, asks for its password, or cannot be opened. */
export function NotOpen(props: Props) {
  const { says, file, isLarge, isPhone, onUnlock, onRetry, onHome, onOther, onClose } = props;
  const { t } = useLanguage();
  const { state } = file;
  const name = file.file.name.replace(/\.pdf$/i, '');
  const isLost = state.type === 'failed' && state.code === 'not-loaded';
  return (
    <>
      <AppBar label={says('fileBar')}>
        {isPhone ? (
          <BackButton says={says} onPress={onClose} />
        ) : (
          <HomeButton says={says} onPress={onHome} />
        )}
        <FileMenu {...{ says, name, onOther, onClose }} state={state.type} onRename={undefined} />
      </AppBar>
      <div class="editor-ground">
        {state.type === 'locked' ? (
          <StateCard name="locked" icon="lock">
            <PasswordPrompt name={file.file.name} state={state} onSubmit={onUnlock} />
          </StateCard>
        ) : state.type === 'failed' ? (
          <StateCard name="failed" icon="warning" isAlert>
            <p class="problem">{t(isLost ? 'tool.notStarted' : `error.${failure(state.code)}`)}</p>
            <div class="state-actions">
              {isLost ? (
                <Button kind="primary" data-action="retry" onPress={onRetry}>
                  {t('tool.retry')}
                </Button>
              ) : (
                <Button kind="primary" icon="folder" data-action="other" onPress={onOther}>
                  {says('fileOther')}
                </Button>
              )}
              <Button data-action="close-file" onPress={onClose}>
                {says('fileClose')}
              </Button>
            </div>
          </StateCard>
        ) : (
          <div class="editor-opening" role="status" data-state="opening">
            <span class="part-turning" aria-hidden="true" />
            <p>{t('files.opening')}</p>
            {isLarge && <p class="hint">{t('files.heavy')}</p>}
          </div>
        )}
      </div>
    </>
  );
}

type Code = Extract<FileEntry['state'], { type: 'failed' }>['code'];
const failure = (code: Code): Exclude<Code, 'not-loaded'> =>
  code === 'not-loaded' ? 'engine-failure' : code;

function StateCard({
  name,
  icon,
  isAlert = false,
  children,
}: {
  readonly name: string;
  readonly icon: PartIconName;
  readonly isAlert?: boolean;
  readonly children: ComponentChildren;
}) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // The field of the password, or else the first thing that can be done.
    root.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, []);
  return (
    <div
      ref={root}
      class="state-card"
      data-state={name}
      data-ground="light"
      {...(isAlert ? { role: 'alert' } : {})}
    >
      <PartIcon name={icon} />
      {children}
    </div>
  );
}
