import { useEffect, useRef } from 'preact/hooks';
import { letterOf } from '../../history-tools.tsx';
import type { EditorTool } from '../contract.ts';
import { hasSelection } from '../selecting.ts';
import { toolOfKey } from './tools.ts';

export interface FrameKeys {
  readonly onTool: (tool: EditorTool) => void;
  readonly onSave: () => void;
  /** For the chosen thing, wherever the focus is. Undefined without one. */
  readonly onDelete: (() => void) | undefined;
  readonly onDuplicate: (() => void) | undefined;
  /** Nothing nearer took Escape. Says whether there was anything to leave. */
  readonly onEscape: () => boolean;
  /** All pages are shown as a grid, which has its own keys. */
  readonly isOrganising: boolean;
}

/** Where letters are typed. */
const TYPED = 'textarea, select, input:not([type=radio], [type=checkbox]), [contenteditable]';
/** What lies over the editor for a while, and has keys of its own. */
const OVER = '[role=dialog], [role=alertdialog], [role=menu], dialog[open]';

export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(TYPED) !== null;

/** The keys of the frame: one letter for a tool, and what there is for the file and the chosen thing. */
export function useFrameKeys(keys: FrameKeys): void {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { onTool, onSave, onDelete, onDuplicate, onEscape, isOrganising } = latest.current;
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (document.querySelector(OVER) !== null) return;
      const letter = letterOf(event);
      const isCommand = event.ctrlKey || event.metaKey;
      if (isCommand && !event.shiftKey && letter === 's') {
        // Also while somebody types: the browser would save the page.
        event.preventDefault();
        onSave();
        return;
      }
      if (isTyping(event.target)) return;
      if (isOrganising && event.key !== 'Escape') return;
      if (isCommand) {
        if (letter !== 'd' || event.shiftKey || onDuplicate === undefined) return;
        event.preventDefault();
        onDuplicate();
        return;
      }
      if (event.key === 'Escape') {
        if (onEscape()) event.preventDefault();
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        // Safari goes somewhere else with it, and the selected words were lost.
        if (onDelete !== undefined || hasSelection()) event.preventDefault();
        onDelete?.();
        return;
      }
      const tool = event.shiftKey || letter === undefined ? undefined : toolOfKey(letter);
      if (tool === undefined) return;
      event.preventDefault();
      onTool(tool);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
