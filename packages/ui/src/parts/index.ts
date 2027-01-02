/**
 * The parts that the editor, the home page and the tools are made of. What each is for, with every state to look at:
 * docs/design/parts.md, and /en/parts/ on staging. Styles: "parts.css", which whoever uses them imports.
 */
export type { Extra, Ground, Place } from './common.ts';
export { PartIcon, partIconNames, type PartIconName } from './icon.tsx';
export {
  Button,
  IconButton,
  SplitButton,
  type ButtonProps,
  type IconButtonProps,
  type SplitButtonProps,
} from './button.tsx';
export { Field, NumberField, type FieldProps, type NumberFieldProps } from './field.tsx';
export { CheckRow, ColourDots, SegmentedChoice, type ColourDot, type Segment } from './choice.tsx';
export { Menu, MenuButton, type MenuItem } from './menu.tsx';
export { Drop, DropOrSheet, useIsPhone, type DropProps } from './drop.tsx';
export { Sheet } from './sheet.tsx';
export { Question } from './question.tsx';
export { forgetHints, Hint, HINT_TIME } from './hint.tsx';
export { FloatingBar, type BarAction } from './floating-bar.tsx';
export { CornerHandles } from './handles.tsx';
export { Banner, Panel, type PanelTab } from './panel.tsx';
export {
  AppBar,
  BarLine,
  BarSpace,
  BottomBar,
  BottomBarItem,
  CountChip,
  OptionsBar,
  ToolBar,
  ToolButton,
  type ToolButtonProps,
  type ToolChoice,
} from './bars.tsx';
export { useArrowKeys, useSurface } from './surface.ts';
export { useFold } from './fold.ts';
export { isInRoom, keyboardHeight, placeBeside, shownIn, type Rect, type Wish } from './place.ts';
