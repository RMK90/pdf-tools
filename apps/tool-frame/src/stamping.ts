import type { RemoteEngine } from '@pdf-tools/pdf-core';
import {
  keptPages,
  type OptionValues,
  type PagesState,
  type StampInput,
  type WorkInput,
} from '@pdf-tools/ui';
import {
  batesPlan,
  headerFooterPlan,
  pageNumberPlan,
  watermarkPlaces,
  type HeaderFooterOptions,
  type PageNumberOptions,
  type WatermarkOptions,
} from './stamp-plan.ts';

interface Asked {
  readonly options: OptionValues;
  readonly input: WorkInput;
  readonly pages: PagesState;
}

/** What a tool puts where. The preview and the work use the same plan, so they always agree. */
export type StampPlanner = (engine: RemoteEngine, asked: Asked) => Promise<StampInput>;

export const stampPlanners = {
  watermark: async (engine, { options, input, pages }) => {
    const chosen = keptPages(pages, 'some').map(({ page }) => page);
    // The interface makes the options from the same schema, so they have these types.
    const wanted = {
      ...(options as unknown as WatermarkOptions),
      below: options['layer'] === 'below',
    };
    const nothing = { contents: [], places: [] };
    if (options['kind'] === 'picture') {
      const { picture } = input;
      if (picture === undefined) return nothing;
      const size = [picture.width, picture.height] as const;
      return {
        contents: [{ type: 'picture', picture }],
        places: watermarkPlaces(wanted, size, pages.shapes, chosen),
      };
    }
    const text = String(options['text']).trim();
    if (text === '') return nothing;
    const bold = options['bold'] === true;
    // Measured in the letters it is written with: bold ones are wider.
    const style = { size: 48, direction: directionOf(text), align: 'start', bold } as const;
    const size = await engine.measureText(text, style);
    return {
      contents: [{ type: 'text', text, color: colourOf(String(options['colour'])), ...style }],
      places: watermarkPlaces(wanted, size, pages.shapes, chosen),
    };
  },

  'page-numbers': (_engine, { options, pages }) =>
    Promise.resolve(pageNumberPlan(options as unknown as PageNumberOptions, pages.shapes)),

  /** Of the first file, which the preview shows. The work gives the others their first number. */
  bates: (_engine, { options, pages }) =>
    Promise.resolve(batesStamps(options, Number(options['start']), pages.shapes)),

  'header-footer': (_engine, { options, pages }) => {
    const wanted = options as unknown as HeaderFooterOptions;
    // By the direction of the document, which says more about its language than the page does.
    const language = wanted.direction === 'rtl' ? 'ar' : 'en';
    const date = new Intl.DateTimeFormat(`${language}-u-nu-latn`, { dateStyle: 'long' });
    return Promise.resolve(headerFooterPlan(wanted, pages.shapes, date.format(new Date())));
  },
} satisfies Record<string, StampPlanner>;

export const batesStamps = (
  options: OptionValues,
  first: number,
  shapes: PagesState['shapes'],
): StampInput =>
  batesPlan(
    options,
    first,
    directionOf(`${String(options['prefix'])}${String(options['suffix'])}`),
    shapes,
  );

const directionOf = (text: string) =>
  /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text) ? 'rtl' : 'ltr';

/** From the form "#rrggbb". */
function colourOf(text: string): [number, number, number] {
  const part = (at: number) => Number.parseInt(text.slice(at, at + 2), 16) / 255;
  return [part(1), part(3), part(5)];
}
