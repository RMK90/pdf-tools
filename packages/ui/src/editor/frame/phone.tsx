import type { ComponentChildren, RefObject } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  BottomBar,
  BottomBarItem,
  Button,
  IconButton,
  OptionsBar,
  Sheet,
} from '../../parts/index.ts';
import type { PartIconName } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { EditorTool, Says } from '../contract.ts';
import { MORE_TOOLS, phoneTool, PHONE_TOOLS, TOOLS } from './tools.ts';

interface BottomProps {
  readonly says: Says;
  readonly tool: EditorTool;
  readonly isMoreOpen: boolean;
  /** Undefined for a press on the one that is on, which ends it. */
  readonly onTool: (tool: EditorTool) => void;
  readonly onPages: () => void;
  readonly onMore: () => void;
}

/** The five in the bottom bar of a phone. */
export function PhoneTools({ says, tool, isMoreOpen, onTool, onPages, onMore }: BottomProps) {
  const open = phoneTool(tool);
  return (
    <BottomBar label={says('toolBar')}>
      {PHONE_TOOLS.map(({ tool: own, label }) => (
        <BottomBarItem
          key={own}
          icon={TOOLS[own].icon}
          label={says(label)}
          isOpen={open === own}
          data-tool={own}
          onPress={() => {
            onTool(open === own ? 'select' : own);
          }}
        />
      ))}
      <BottomBarItem
        icon="pages"
        label={says('pages')}
        data-tool="organise"
        data-action="organise"
        onPress={onPages}
      />
      <BottomBarItem
        icon="more"
        label={says('more')}
        isOpen={open === 'more' ? true : undefined}
        isExpanded={isMoreOpen}
        aria-haspopup="dialog"
        data-tool="more"
        onPress={onMore}
      />
    </BottomBar>
  );
}

interface MoreProps {
  readonly says: Says;
  readonly onTool: (tool: EditorTool) => void;
  /** What is no tool: search, comments, contents, help. */
  readonly others: readonly {
    readonly id: string;
    readonly label: string;
    readonly icon: PartIconName;
    readonly act: () => void;
  }[];
  readonly onClose: () => void;
}

/** "More" on a phone. */
export function MoreSheet({ says, onTool, others, onClose }: MoreProps) {
  const { t } = useLanguage();
  return (
    <Sheet title={says('more')} closeLabel={t('viewer.close')} onClose={onClose}>
      <div class="more-tools">
        {MORE_TOOLS.map((tool) => (
          <MoreItem
            key={tool}
            id={tool}
            icon={TOOLS[tool].icon}
            label={says(TOOLS[tool].label)}
            onPress={() => {
              onClose();
              onTool(tool);
            }}
          />
        ))}
      </div>
      <div class="more-tools" data-second="">
        {others.map(({ id, label, icon, act }) => (
          <MoreItem
            key={id}
            {...{ id, icon, label }}
            onPress={() => {
              onClose();
              act();
            }}
          />
        ))}
      </div>
    </Sheet>
  );
}

function MoreItem({
  id,
  icon,
  label,
  onPress,
}: {
  readonly id: string;
  readonly icon: PartIconName;
  readonly label: string;
  readonly onPress: () => void;
}) {
  return <BottomBarItem icon={icon} label={label} data-more={id} onPress={onPress} />;
}

interface SettingsProps {
  readonly says: Says;
  readonly label: string;
  readonly isPhone: boolean;
  readonly children: ComponentChildren;
  readonly onDone: () => void;
}

/** Whether the strip has room for the word "Done" beside all there is to choose. A tick is shorter. */
function useRoomForDone(strip: RefObject<HTMLElement | null>, isPhone: boolean): boolean {
  const [hasRoom, setHasRoom] = useState(true);
  /** How much longer the word is. It is known while it is there. */
  const longer = useRef(0);
  const measure = () => {
    const own = strip.current?.querySelector<HTMLElement>('.part-options-own');
    const last = own?.lastElementChild;
    const button = strip.current?.querySelector<HTMLElement>('[data-action=tool-done]');
    if (!isPhone || !own || !last || !button) return;
    const ends = [own.firstElementChild ?? last, last].map((one) => one.getBoundingClientRect());
    const needed =
      Math.max(...ends.map(({ right }) => right)) - Math.min(...ends.map(({ left }) => left));
    const { width } = own.getBoundingClientRect();
    // What is on the screen, and not what was last asked for: a font can come in between.
    const isWord = button.matches('.part-button');
    if (isWord) longer.current = button.getBoundingClientRect().width - TICK;
    // The word comes back only where there is clearly room for it, or the two would take turns.
    setHasRoom(isWord ? needed <= width + 0.5 : needed <= width - longer.current - TICK / 4);
  };
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    window.addEventListener('resize', measure);
    void document.fonts.ready.then(measure);
    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [isPhone]);
  return hasRoom;
}
/** In pixels, as wide as a button with a sign alone. */
const TICK = 44;

/** The settings of the tool that is on: over the top of the pages, or on a phone above the bottom bar. */
export function ToolSettings({ says, label, isPhone, children, onDone }: SettingsProps) {
  const strip = useRef<HTMLDivElement>(null);
  const hasRoom = useRoomForDone(strip, isPhone);
  return (
    <div ref={strip} class="tool-settings" data-settings="">
      <OptionsBar
        kind={isPhone ? 'strip' : 'bar'}
        label={label}
        end={
          isPhone &&
          (!hasRoom ? (
            <IconButton
              icon="check"
              label={says('lineDone')}
              data-action="tool-done"
              onPress={onDone}
            />
          ) : (
            <Button kind="plain" isSlim data-action="tool-done" onPress={onDone}>
              {says('lineDone')}
            </Button>
          ))
        }
      >
        {children}
      </OptionsBar>
    </div>
  );
}
