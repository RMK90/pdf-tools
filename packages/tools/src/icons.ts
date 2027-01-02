import type { ToolDefinition } from './types.ts';

/** Every tool that does its work in the browser. A tool without an icon does not pass the type check. */
export type ToolId = ToolDefinition['run']['operation'];

/** An icon of 24 by 24, drawn with strokes of 2 in the colour of the text around it. */
export interface ToolIcon {
  readonly path: string;
  /** The one part that is filled. */
  readonly solid?: string;
  /** Points along the line of text, and turns round where text runs from the right. */
  readonly turns?: true;
}

const page = 'M5 2h9l5 5v15H5z M14 2v5h5';
/** The same with room for something at its lower corner. */
const openPage = 'M8.5 22H4V2h8l5 5v1.5 M12 2v5h5';
const plainPage = 'M5 2h14v20H5z';

export const toolIcons: Readonly<Record<ToolId, ToolIcon>> = {
  merge: {
    path: 'M3 3h6v7H3z M3 14h6v7H3z M9 6.5h2a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9 M13 12h8 M17.5 8.5 21 12l-3.5 3.5',
    turns: true,
  },
  split: { path: 'M5 8V2h14v6 M5 16v6h14v-6 M3 12h2 M9 12h1 M14 12h1 M19 12h2' },
  'extract-pages': { path: 'M7 2h10v11H7z M12 10V6 M10 7.5l2-2 2 2 M4 17h16 M4 21.5h16' },
  'delete-pages': { path: `${openPage} M13 14l7 7 M20 14l-7 7` },
  reorder: {
    path: 'M3 3h7v8H3z M14 13h7v8h-7z M14 4h5v5 M16.5 6.5 19 9l2.5-2.5 M10 20H5v-5 M2.5 17.5 5 15l2.5 2.5',
    turns: true,
  },
  rotate: { path: 'M3 9h10v13H3z M9 4h6a4 4 0 0 1 4 4v6 M15.5 11l3.5 3.5 3.5-3.5' },
  compare: {
    path: 'M2 4h8v16H2z M14 4h8v16h-8z M5 9h2 M5 15h2 M17 9h2',
    solid: 'M20 15a2 2 0 1 1-4 0a2 2 0 0 1 4 0z',
  },
  compress: { path: `${plainPage} M12 5.5V10 M9 7.5l3 3 3-3 M12 18.5V14 M9 16.5l3-3 3 3` },
  'compress-to-size': {
    path: 'M12 1.5V6 M9 3.5l3 3 3-3 M3 10h18 M3 22v-8l3.5 4L10 14v8 M14 14v8h4a2 2 0 0 0 0-4h-4 M14 14h3.5a2 2 0 0 1 0 4',
  },
  'compress-image': {
    path: 'M7.5 3h9v18h-9z M7.5 17l4.5-4.5 4.5 4.5 M1.5 9l3 3-3 3 M22.5 9l-3 3 3 3',
    solid: 'M13.8 8a1.8 1.8 0 1 1-3.6 0a1.8 1.8 0 0 1 3.6 0z',
  },
  'resize-image': {
    path: 'M12 6H3v15h15v-9 M3 18l4.5-4.5L15 21 M16 2.5h5.5V8 M21.5 2.5 15 9',
  },
  'convert-image': {
    path: 'M7.5 7.5h9v9h-9z M8 3h9a4 4 0 0 1 4 4v5 M19 10l2 2 2-2 M16 21H7a4 4 0 0 1-4-4v-5 M1 14l2-2 2 2',
    solid: 'M8 16.5v-2.5l2.5-3 3 3 1-1 2 2v1.5z',
  },
  'images-to-pdf': {
    path: 'M2 2h11v9H2z M4 15v2a2 2 0 0 0 2 2h4.5 M8 16.5l2.5 2.5L8 21.5 M14.5 13h4l3.5 3.5V22h-7.5z',
    solid: 'M2.5 10.5V9l3-4 3 3 1-1 3 3v.5z',
    turns: true,
  },
  'pdf-to-images': {
    path: 'M2 12h4l3.5 3.5V22H2z M3.5 8.5V7a2 2 0 0 1 2-2H8.5 M6 2.5 8.5 5 6 7.5 M12 2h10v9H12z',
    solid: 'M12.5 10.5V9l3-4 3 3 1-1 2 2v1.5z',
    turns: true,
  },
  'pdf-to-text': { path: `${page} M8.5 11.5h7 M12 11.5V18` },
  'pdf-to-word': { path: `${page} M8 11.5 9.7 18l2.3-5 2.3 5 1.7-6.5` },
  'pdf-to-excel': { path: `${plainPage} M5 8.5h14 M5 15.2h14 M11 8.5V22` },
  ocr: {
    path: 'M3 7V5a2 2 0 0 1 2-2h2 M17 3h2a2 2 0 0 1 2 2v2 M21 17v2a2 2 0 0 1-2 2h-2 M7 21H5a2 2 0 0 1-2-2v-2 M7.5 17 12 7l4.5 10 M9.3 13.5h5.4',
  },
  'repair-arabic': {
    path: 'M10 22H3V2h14v9 M12 6.5a2.2 2.2 0 1 0-1.5 4H12 c-3 0-5 1.5-5 3.7 0 2 1.6 3.3 4 3.3 M14.5 18.5l2.5 2.5 5-5.5',
  },
  zip: {
    path: 'M2.5 3.5H9L11.5 7h10v13.5h-19z M14 7v5',
    solid: 'M13.4 12h1.2a1 1 0 0 1 1 1v3.8a1 1 0 0 1-1 1h-1.2a1 1 0 0 1-1-1V13a1 1 0 0 1 1-1z',
  },
  unzip: { path: 'M12 7H9.5L7.5 4H2v16l3.5-9H22l-3.5 9H2 M17 7V1.5 M14 4l3-2.5L20 4' },
  crop: { path: 'M6 1.5V18h16.5 M1.5 6H18v16.5 M10.5 10h3 M10.5 14h3' },
  'crop-image': {
    path: 'M8 2H3v5 M16 22h5v-5 M15 9a3 3 0 1 1-6 0a3 3 0 0 1 6 0z M6 19a6 5 0 0 1 12 0',
  },
  'add-text': {
    path: 'M2 6V3.5h12V6 M8 3.5V20.5 M16.5 4c2 0 3 1 3 2.5C19.5 5 20.5 4 22.5 4 M19.5 6.5v11 M16.5 20c2 0 3-1 3-2.5 0 1.5 1 2.5 3 2.5',
  },
  'edit-pdf': { path: `${openPage} M12.5 22.5l1-4 6-6 3 3-6 6z` },
  'header-footer': { path: `${plainPage} M5 7h14 M5 17h14` },
  'page-numbers': { path: `${plainPage} M9 7h6 M10.5 13l2-1.3v6.8 M10.3 18.5h4.4` },
  watermark: { path: `${plainPage} M8.5 12.5 15 6 M9 18l6.5-6.5` },
  bates: {
    path: 'M10 8.5C10 7 9 6.5 9 5a3 3 0 0 1 6 0c0 1.5-1 2-1 3.5 M4 10h16 M6.5 15h4v7h-4z M14.5 16.5l2.5-1.5v7',
  },
  repair: {
    path: 'M5 14V2h9l5 5v15h-7.5 M14 2v5h5',
    solid:
      'M15.9 11.2A4 4 0 0 1 10.6 16.5L5.1 22.1A1.5 1.5 0 0 1 2.9 19.9L8.5 14.4A4 4 0 0 1 13.8 9.1L10.9 12L13 14.1z',
  },
  protect: {
    path: `${openPage} M14 15.5V14a2.5 2.5 0 0 1 5 0v1.5`,
    solid: 'M13 15.5h7a1 1 0 0 1 1 1V22a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-5.5a1 1 0 0 1 1-1z',
  },
  unlock: { path: `${openPage} M12.5 17h9v5.5h-9z M14.5 17v-2.5a2.5 2.5 0 0 1 4.8-1` },
  redact: { path: `${plainPage} M9 6.5h6 M9 17.5h6`, solid: 'M7.5 10h9v4h-9z' },
  inspect: { path: `${openPage} M20 15.5a4 4 0 1 1-8 0a4 4 0 0 1 8 0z M18.5 18.5 22 22` },
  metadata: {
    path: openPage,
    solid: 'M11.5 11.5h5.5l6 6-5.5 5.5-6-6z M14.7 13a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 0 0 0-3.4z',
  },
  sign: {
    path: 'M3 21h18 M3 15.5c3.5-1 7-11.5 9-11.5s-3 12-.5 12 2.5-5 4.5-5-.5 4.5 5 4.5',
    turns: true,
  },
  'fill-form': { path: `${plainPage} M9 8l2 2 4-4 M8.5 14h7v4h-7z` },
  flatten: { path: 'M12 2l9 4-9 4-9-4z M12 13v5 M9 15.5l3 3 3-3 M3 22h18' },
};

/** Pages of a tool that stand in the lists by themselves, each by its id within the tool. */
export const pageIcons: Readonly<Record<string, ToolIcon>> = {
  'id-photo': {
    path: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M15 9a3 3 0 1 1-6 0a3 3 0 0 1 6 0z M7.5 22v-1.5a4.5 4.5 0 0 1 9 0V22',
  },
};

/** The icon of a tool, by its id, or that of a page with one of its own. */
export function iconOf(id: string): ToolIcon {
  const icon = Object.entries({ ...toolIcons, ...pageIcons }).find(([known]) => known === id)?.[1];
  if (icon === undefined) throw new Error(`The tool "${id}" has no icon`);
  return icon;
}
