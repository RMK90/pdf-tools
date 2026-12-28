import type * as mupdf from 'mupdf';

interface Kept {
  readonly constructor: { readonly _finalizer?: { unregister: (one: unknown) => void } };
}

/**
 * MuPDF lends a gradient to a script that looks at a page, and its own JavaScript later gives it back
 * a second time, which ends the engine. So whoever gets one says here that it is not to be given back.
 */
export function lent(shade: mupdf.Shade): mupdf.Shade {
  (shade as unknown as Kept).constructor._finalizer?.unregister(shade);
  return shade;
}
