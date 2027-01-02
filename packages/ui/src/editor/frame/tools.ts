import type { PartIconName } from '../../parts/index.ts';
import type { EditorTool } from '../contract.ts';

/** What the frame knows of each tool: its name, its icon, its key, and where a phone has it. */
interface ToolFacts {
  /** In the texts of the tool. */
  readonly label: string;
  readonly icon: PartIconName;
  /** A letter that chooses it, as it stands on a Latin keyboard. */
  readonly key?: string;
  /** It stays on after one thing was placed, until another one is chosen or Escape is pressed. */
  readonly stays?: boolean;
}

/** In the order of the tool bar (docs/tools/edit-pdf.md). */
export const TOOLS: Readonly<Record<EditorTool, ToolFacts>> = {
  select: { label: 'drawSelect', icon: 'select', key: 'v' },
  text: { label: 'toolText', icon: 'text', key: 't' },
  line: { label: 'toolLine', icon: 'editText' },
  sign: { label: 'toolSign', icon: 'sign', key: 's' },
  highlight: { label: 'markHighlight', icon: 'highlight', key: 'h', stays: true },
  draw: { label: 'tabDraw', icon: 'draw', key: 'd', stays: true },
  shape: { label: 'commentShape', icon: 'shape' },
  note: { label: 'drawNote', icon: 'note', key: 'n' },
  stamp: { label: 'drawStamp', icon: 'stamp' },
  image: { label: 'drawImage', icon: 'image' },
  qr: { label: 'drawCode', icon: 'qr' },
};

/** Those in the bottom bar of a phone. "Pages" and "More" follow them. */
export const PHONE_TOOLS = [
  { tool: 'text', label: 'tabText' },
  { tool: 'sign', label: 'toolSign' },
  { tool: 'highlight', label: 'toolMark' },
] as const satisfies readonly { readonly tool: EditorTool; readonly label: string }[];

/** Those behind "More" on a phone. The strip of "Mark" has the pen as well. */
export const MORE_TOOLS = [
  'line',
  'draw',
  'shape',
  'note',
  'stamp',
  'image',
  'qr',
] as const satisfies readonly EditorTool[];

/** Which button of the bottom bar stands for a tool. "Mark" has the pen as well. */
export const phoneTool = (tool: EditorTool): string | undefined =>
  tool === 'select'
    ? undefined
    : tool === 'draw'
      ? 'highlight'
      : PHONE_TOOLS.some((one) => one.tool === tool)
        ? tool
        : 'more';

export const toolOfKey = (letter: string): EditorTool | undefined =>
  (Object.keys(TOOLS) as EditorTool[]).find((tool) => TOOLS[tool].key === letter);
