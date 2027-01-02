import type { ComponentChildren } from 'preact';
import { BottomBar, BottomBarItem, Button, OptionsBar, Sheet } from '../../parts/index.ts';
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

/** The settings of the tool that is on: over the top of the pages, or on a phone above the bottom bar. */
export function ToolSettings({ says, label, isPhone, children, onDone }: SettingsProps) {
  return (
    <div class="tool-settings" data-settings="">
      <OptionsBar
        kind={isPhone ? 'strip' : 'bar'}
        label={label}
        end={
          isPhone && (
            <Button kind="plain" isSlim data-action="tool-done" onPress={onDone}>
              {says('lineDone')}
            </Button>
          )
        }
      >
        {children}
      </OptionsBar>
    </div>
  );
}
