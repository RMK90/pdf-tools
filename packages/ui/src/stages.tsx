/**
 * The tools that work on a large page or picture: a script of its own, which the pages of these tools name from the
 * start. All others load it after they are shown, so that a file can go on to one of them without a request.
 */
export { CropStage } from './crop-stage.tsx';
export { FormFill } from './form-fill.tsx';
export { HeaderSlots, HeaderStarts } from './header-slots.tsx';
export { InspectTool } from './inspect-tool.tsx';
export { PictureCropStage } from './picture-crop-stage.tsx';
export { RedactTool } from './redact-tool.tsx';
export { SignTool } from './sign-tool.tsx';
export { TextTool } from './text-tool.tsx';
