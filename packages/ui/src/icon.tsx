/** Drawn for this project. Decoration only: the control around it has the name. */
const paths = {
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  remove: 'M6 6l12 12M18 6L6 18',
  handle: 'M5 9h14M5 15h14',
  rotate: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
} as const;

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
