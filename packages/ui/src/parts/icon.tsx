/**
 * The icons of the parts, drawn for this project by the rules of docs/design/icons.md. They stand apart from
 * those of "../icon.tsx", so that a tool without the parts does not load them.
 */
const paths = {
  // To go and to close
  earlier: 'M15 5l-7 7 7 7',
  later: 'M9 5l7 7-7 7',
  open: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  // The app bar
  search: 'M17 11a6 6 0 1 1-12 0a6 6 0 0 1 12 0zM15.5 15.5L20 20',
  undo: 'M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3',
  redo: 'M15 5l5 5-5 5M20 10H10a5 5 0 0 0 0 10h3',
  comments: 'M4 4h16v13H10l-4 4v-4H4zM8 8.5h8M8 12.5h5',
  help: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01',
  fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  fitWidth: 'M3 4v16M21 4v16M6.5 12h11M9.5 9l-3 3 3 3M14.5 9l3 3-3 3',
  fitPage: 'M6 3h12v18H6zM9.5 9L12 6.5 14.5 9M9.5 15l2.5 2.5 2.5-2.5',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  folder: 'M2.5 4.5H9L11.5 8h10v12h-19z',
  // The tools of the editor
  select: 'M5 3l14 8-6 2-2 6z',
  text: 'M5 5h14M12 5v14M9 19h6',
  editText: 'M4 6V4h10v2M9 4v12M7 16h4M14 20l1-3 5-5 2 2-5 5z',
  sign: 'M3 21h18M3 15.5c3.5-1 7-11.5 9-11.5s-3 12-.5 12 2.5-5 4.5-5-.5 4.5 5 4.5',
  highlight: 'M4 20h16M7 16l2-6 7-7 4 4-7 7z',
  draw: 'M3 17c3-6 5-6 6-2s3 4 5-1 4-5 7-2',
  shape: 'M3 3h10v10H3zM21 16a5 5 0 1 1-10 0a5 5 0 0 1 10 0z',
  note: 'M4 4h16v12H9l-5 4z',
  stamp: 'M9 3h6v5l3 4v3H6v-3l3-4zM4 20h16',
  image: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0z',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2',
  pages: 'M3.5 3.5h6.5v6.5H3.5zM14 3.5h6.5v6.5H14zM3.5 14h6.5v6.5H3.5zM14 14h6.5v6.5H14z',
  contents: 'M4 6h16M4 12h16M4 18h10',
  panel: 'M3 4h18v16H3zM9 4v16',
  form: 'M3 5h18v6H3zM3 16h7M14 16h7M3 20h7',
  // What can be done with a thing, with words or with pages
  underline: 'M7 4v7a5 5 0 0 0 10 0V4M5 20h14',
  strike: 'M4 12h16M8 7a4 3 0 0 1 8 0M16 17a4 3 0 0 1-8 0',
  alignStart: 'M4 5h16M4 10h9M4 15h16M4 20h9',
  alignMiddle: 'M4 5h16M7.5 10h9M4 15h16M7.5 20h9',
  alignEnd: 'M4 5h16M11 10h9M4 15h16M11 20h9',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  delete: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  bold: 'M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z',
  size: 'M2.5 19L8 5l5.5 14M4.5 14.5h7M15 19l3-7.5 3 7.5M16.2 16.5h3.6',
  rotate: 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5',
  extract: 'M7 3h10v11H7zM12 11V6M10 8l2-2 2 2M4 18h16',
  crop: 'M6 2v16h16M2 6h16v16',
  addPages: 'M5 3h9l5 5v13H5zM12 11v6M9 14h6',
  blankPage: 'M5 3h9l5 5v13H5zM14 3v5h5',
  line: 'M5 19L19 5',
  arrow: 'M5 19L19 5M10 5h9v9',
  rectangle: 'M3 5h18v14H3z',
  ellipse: 'M21 12a9 7 0 1 1-18 0a9 7 0 0 1 18 0z',
  date: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
  dot: 'M14 12a2 2 0 1 1-4 0a2 2 0 0 1 4 0zM12 12h.01',
  // Fields and sentences
  show: 'M2.5 12c5-8.5 14-8.5 19 0c-5 8.5-14 8.5-19 0zM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  hide: 'M2.5 12c5-8.5 14-8.5 19 0c-5 8.5-14 8.5-19 0zM5 20L19 4',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  keyboard: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8',
  info: 'M8.5 10.5H12V19M8 19h8M12 5.5h.01',
  warning: 'M12 4L2.5 20h19zM12 10v4M12 17h.01',
} as const;

/** Those with a direction along the line of text. They turn round where it runs from the right. */
const alongTheLine: ReadonlySet<string> = new Set([
  'earlier',
  'later',
  'undo',
  'redo',
  'contents',
  'alignStart',
  'alignEnd',
  'panel',
  'sign',
  // The Arabic question mark is this one, turned round.
  'help',
]);

export type PartIconName = keyof typeof paths;
export const partIconNames = Object.keys(paths) as readonly PartIconName[];
export const partIconPath = (name: PartIconName): string => paths[name];

/** Decoration alone: the control around it has the name. */
export function PartIcon({ name }: { readonly name: PartIconName }) {
  return (
    <svg
      class="part-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-heavy={name === 'more' || undefined}
      data-flip={alongTheLine.has(name) || undefined}
    >
      <path d={paths[name]} />
    </svg>
  );
}
