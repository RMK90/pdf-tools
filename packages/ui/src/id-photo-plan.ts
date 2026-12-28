import type { PixelSize } from './model.ts';

/** What the frame knows of the sizes in packages/tools/src/id-photos: no sources, one language. */
export interface PhotoChoices {
  /** How many of the countries, from the first, people search for most. The rest are by alphabet. */
  readonly searched: number;
  readonly countries: readonly {
    readonly id: string;
    readonly name: string;
    readonly documents: readonly PhotoChoice[];
  }[];
}

export interface PhotoMeasure {
  readonly unit: 'mm' | 'in' | 'px';
  readonly width: number;
  readonly height: number;
  readonly dpi?: number;
}

export interface PhotoChoice {
  readonly id: string;
  readonly name: string;
  readonly size: PhotoMeasure;
  /** Other sizes that offices ask for, for the same document. */
  readonly alternates?: readonly PhotoMeasure[];
  readonly head?: { readonly from: number; readonly to: number; readonly unit: 'mm' | 'percent' };
  readonly kilobytes?: { readonly from?: number; readonly to?: number };
  readonly isSignature?: boolean;
  /** What the office does not take, in words. */
  readonly notice?: string;
  /** An authority asks for it. Otherwise it is what people are usually asked for. */
  readonly isRule: boolean;
}

/** Where a page or a link begins. */
export interface PhotoStart {
  readonly country?: string;
  readonly document?: string;
  /** Begins with the numbers of a form, and shows them. */
  readonly isForm?: boolean;
}

export interface PhotoState {
  readonly country: string;
  /** Empty while a plain size was chosen. */
  readonly document: string;
  /** Which of the sizes of the document, from 0. */
  readonly alternate: number;
  /** Of "photoSizes", while no document is chosen. */
  readonly plain: string;
  /** The numbers below count, and neither the document nor the plain size. */
  readonly isForm: boolean;
  readonly unit: 'px' | 'cm';
  readonly width: number;
  readonly height: number;
  readonly isSignature: boolean;
  /** Limits of the file in kilobytes. 0 for none. */
  readonly from: number;
  readonly to: number;
}

/** What is made in the end, whatever way was taken to it. */
export interface PhotoWork {
  /** Undefined for a signature in its own shape. */
  readonly size?: PixelSize;
  readonly dpi?: number;
  readonly millimetres?: { readonly width: number; readonly height: number };
  /** The office counts in inches. */
  readonly isInInches?: true;
  readonly kilobytes: { readonly from?: number; readonly to?: number };
}

const mm = (id: string, width: number, height: number, isInCm = true) =>
  ({ id, size: { unit: 'mm', width, height }, isInCm }) as const;
/** The sizes most often asked for (docs/unseenkit-id-photo-pages.md), by the unit people call them in. */
export const photoSizes: readonly {
  readonly id: string;
  readonly size: PhotoMeasure;
  readonly isInCm: boolean;
}[] = [
  mm('35x45', 35, 45, false),
  { id: '2x2in', size: { unit: 'in', width: 2, height: 2 }, isInCm: false },
  mm('40x60', 40, 60),
  mm('30x40', 30, 40),
  mm('40x50', 40, 50),
  mm('40x40', 40, 40),
  mm('50x70', 50, 70),
];

const PRINT_DPI = 300;
const MM_PER_INCH = 25.4;

export function photoPixels({ unit, width, height, dpi = PRINT_DPI }: PhotoMeasure): PixelSize {
  if (unit === 'px') return { width, height };
  const inches = unit === 'in' ? 1 : MM_PER_INCH;
  const pixels = (length: number) => Math.max(1, Math.round((length / inches) * dpi));
  return { width: pixels(width), height: pixels(height) };
}

const EMPTY = { width: 3.5, height: 4.5, unit: 'cm', isForm: false, plain: '' } as const;

export function startPhoto(choices: PhotoChoices, start: PhotoStart): PhotoState {
  const { countries } = choices;
  const country = countries.find(({ id }) => id === start.country) ?? countries[0];
  if (country === undefined) throw new Error('There are no countries to choose from');
  const state = chooseDocument(
    choices,
    {
      ...EMPTY,
      country: country.id,
      document: '',
      alternate: 0,
      isSignature: false,
      from: 0,
      to: 0,
    },
    country.id,
    start.country === country.id ? start.document : undefined,
  );
  return start.isForm === true ? { ...state, isForm: true, from: 0, to: 0 } : state;
}

/** The first document of the country, unless one is named that it has. */
export function chooseDocument(
  choices: PhotoChoices,
  state: PhotoState,
  country: string,
  document?: string,
): PhotoState {
  const { documents = [] } = choices.countries.find(({ id }) => id === country) ?? {};
  const chosen = documents.find(({ id }) => id === document) ?? documents[0];
  if (chosen === undefined) return state;
  return {
    ...state,
    country,
    document: chosen.id,
    alternate: 0,
    plain: '',
    isForm: false,
    isSignature: chosen.isSignature === true,
    from: chosen.kilobytes?.from ?? 0,
    to: chosen.kilobytes?.to ?? 0,
  };
}

export const chooseSize = (state: PhotoState, plain: string): PhotoState => ({
  ...state,
  plain,
  document: '',
  isForm: false,
  isSignature: false,
  // Those of the document. Limits that were typed for no document stay.
  ...(state.document === '' ? {} : { from: 0, to: 0 }),
});

/** The document that is chosen and counts. */
export function chosenDocument(
  { countries }: PhotoChoices,
  { country, document, isForm }: PhotoState,
): PhotoChoice | undefined {
  if (isForm) return undefined;
  return countries.find(({ id }) => id === country)?.documents.find(({ id }) => id === document);
}

/** The sizes of a document, the usual one first. */
export const measuresOf = ({ size, alternates = [] }: PhotoChoice): readonly PhotoMeasure[] => [
  size,
  ...alternates,
];

function measureOf(choices: PhotoChoices, state: PhotoState): PhotoMeasure | undefined {
  if (state.isForm) {
    const { unit, width, height } = state;
    return unit === 'px'
      ? { unit, width: Math.round(width), height: Math.round(height) }
      : { unit: 'mm', width: width * 10, height: height * 10 };
  }
  const document = chosenDocument(choices, state);
  // A signature that belongs to no document can have any shape.
  if (state.isSignature && document?.isSignature !== true) return undefined;
  if (document !== undefined) return measuresOf(document)[state.alternate] ?? document.size;
  return photoSizes.find(({ id }) => id === state.plain)?.size;
}

export function photoWork(choices: PhotoChoices, state: PhotoState): PhotoWork {
  const limits = [state.from, state.to].filter((limit) => limit > 0);
  const [from, to] =
    limits.length === 2 ? [Math.min(...limits), Math.max(...limits)] : [state.from, state.to];
  const kilobytes = { ...(from > 0 ? { from } : {}), ...(to > 0 ? { to } : {}) };
  const measure = measureOf(choices, state);
  if (measure === undefined) return { kilobytes };
  const size = photoPixels(measure);
  if (measure.unit === 'px') return { size, kilobytes };
  const scale = measure.unit === 'in' ? MM_PER_INCH : 1;
  return {
    size,
    dpi: measure.dpi ?? PRINT_DPI,
    millimetres: { width: measure.width * scale, height: measure.height * scale },
    ...(measure.unit === 'in' ? { isInInches: true as const } : {}),
    kilobytes,
  };
}

/** Of the room above and below the head, this share is above it. The eyes are then where they belong. */
const ABOVE = 0.3;

/** Where the top of the head and the chin go, as shares of the height. */
export function headLines(
  choices: PhotoChoices,
  state: PhotoState,
): { readonly top: number; readonly chin: number } | undefined {
  const document = chosenDocument(choices, state);
  if (document?.head === undefined || state.isSignature) return undefined;
  const { from, to, unit } = document.head;
  const { size } = document;
  const whole = unit === 'percent' ? 100 : size.height * (size.unit === 'in' ? MM_PER_INCH : 1);
  const head = (from + to) / 2 / whole;
  const top = (1 - head) * ABOVE;
  return { top, chin: top + head };
}
