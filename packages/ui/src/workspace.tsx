import type { ToolRunner } from '@pdf-tools/tools';
import type { ComponentChildren, Ref } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Icon } from './icon.tsx';
import { useIsBeside } from './media.ts';
import type { ToolState } from './model.ts';
import { useLanguage } from './text.tsx';

/** Whether a tool has a page or picture to work on. */
export const hasStage = ({ stage, cropsPicture }: ToolRunner): boolean =>
  stage !== undefined || cropsPicture === true;

/**
 * Whether the tool takes the height of the window, so that the file and the controls are in view
 * together. The page around the tool is told, and learns nothing else than that there is a file: the
 * height is the same whatever the file holds and whatever is done with it.
 */
export const fillsWindow = ({ files }: ToolState): boolean => files.length > 0;

interface WorkspaceProps {
  readonly root?: Ref<HTMLDivElement>;
  /** What people work on. In view all the time. */
  readonly stage: ComponentChildren;
  /** What has to be done before anything on the stage. Above it on narrow screens. */
  readonly first?: ComponentChildren;
  /** The pages of the file in a column of their own, before the stage. Only where there is room for it. */
  readonly pages?: ComponentChildren;
  /** Beside the stage, or below it on narrow screens. Scrolls by itself. */
  readonly side: ComponentChildren;
}

/** The two parts of every tool with a stage, see docs/tools/workspace.md. */
export function Workspace({ root, first, pages, stage, side }: WorkspaceProps) {
  const isBeside = useIsBeside();
  return (
    <div class="workspace" {...(root === undefined ? {} : { ref: root })}>
      {first !== undefined && !isBeside && <div class="workspace-first">{first}</div>}
      {pages !== undefined && <div class="workspace-pages">{pages}</div>}
      <div class="workspace-stage">{stage}</div>
      <div class="workspace-side">
        {isBeside && first}
        {side}
      </div>
    </div>
  );
}

interface FoldProps {
  /** For styles and tests. */
  readonly name: string;
  readonly title: string;
  readonly children: ComponentChildren;
}

/** Something that most people leave alone. What is in it is made when it is first opened. */
export function Fold({ name, title, children }: FoldProps) {
  const [wasOpened, setWasOpened] = useState(false);
  return (
    <details
      class="fold"
      data-fold={name}
      onToggle={({ currentTarget }) => {
        if (currentTarget.open) setWasOpened(true);
      }}
    >
      <summary>{title}</summary>
      {wasOpened && <div class="fold-content">{children}</div>}
    </details>
  );
}

/** A button that shows how something works, over what is below it. */
export function Help({ children }: { readonly children: ComponentChildren }) {
  const { t } = useLanguage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (!isOpen) return undefined;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && root.current?.contains(event.target as Node) === true) {
        return;
      }
      setIsOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [isOpen]);
  return (
    <div class="help" ref={root}>
      <button
        type="button"
        class="icon-button"
        data-help=""
        aria-label={t('stage.help')}
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        <Icon name="help" />
      </button>
      <div id={id} class="help-text" hidden={!isOpen}>
        {children}
      </div>
    </div>
  );
}
