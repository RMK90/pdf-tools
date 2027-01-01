import type { ToolIcon as Drawing } from '@pdf-tools/tools';

/** Drawn for this project. Decoration only: the control around it has the name. */
const paths = {
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  remove: 'M6 6l12 12M18 6L6 18',
  handle: 'M5 9h14M5 15h14',
  rotate: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
  enlarge: 'M10 4H4v6M14 20h6v-6M4 4l6 6M20 20l-6-6',
  earlier: 'M15 6l-6 6 6 6',
  later: 'M9 6l6 6-6 6',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  reset: 'M4 4v6h6M4.6 10a8 8 0 1 1-.2 5',
  locked: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  unlocked: 'M6 11h12v9H6zM8.5 11V7a3.5 3.5 0 0 1 6.8-1.2',
  swap: 'M4 8h15l-3.5-3.5M20 16H5l3.5 3.5',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  fitPage: 'M6 3h12v18H6zM9 8l3-3 3 3M9 16l3 3 3-3',
  fitWidth: 'M3 4v16M21 4v16M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3',
  scissors:
    'M9.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M19.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M8.3 7.1L16 20M15.7 7.1L8 20',
  uncut:
    'M9.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M19.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M8.3 7.1L16 20M15.7 7.1L8 20M3 21L21 11',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0M15.5 15.5L20 20',
  contents: 'M8 6h12M11 12h9M11 18h9M4 6h.01M7 12h.01M7 18h.01',
  view: 'M2.5 12c5-8.5 14-8.5 19 0c-5 8.5-14 8.5-19 0zM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  highlight: 'M14.5 4.5l5 5-8.5 8.5H7l-1-4zM12 7l5 5M4 21h16',
  underline: 'M7 4v7a5 5 0 0 0 10 0V4M5 20h14',
  strike:
    'M4 12h16M16.5 8c-.4-2.2-2.2-3.5-4.5-3.5c-2.6 0-4.5 1.4-4.5 3.6M7.3 15.5c.4 2.4 2.2 4 4.8 4c2.7 0 4.7-1.5 4.7-4',
  note: 'M4 5h16v11h-9l-4 4v-4H4z',
  notes: 'M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5',
  copy: 'M9 9h11v11H9zM6 15H4V4h11v2',
  help: 'M9 9a3 3 0 1 1 4.6 2.5c-1.1.7-1.6 1.3-1.6 2.5M12 17.8v.2',
} as const;

/** Icons that point along the line of text, and turn round in right-to-left text. */
const alongTheLine = new Set(['earlier', 'later', 'undo', 'redo']);

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      class="icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-flip={alongTheLine.has(name) ? true : undefined}
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** The icon of a tool, beside its name. */
export function ToolIcon({ of: { path, solid, turns } }: { of: Drawing }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" data-flip={turns}>
      <path d={path} />
      {solid !== undefined && <path d={solid} data-solid="" />}
    </svg>
  );
}
