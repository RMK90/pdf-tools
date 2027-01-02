import type { RemoteContent } from '@pdf-tools/pdf-core';
import type { Thumbnail } from './model.ts';

/** Shares of red, green and blue, as they go into a PDF. */
export type Rgb = readonly [red: number, green: number, blue: number];

/** The same on the screen. */
export const cssColour = (colour: Rgb): string =>
  `rgb(${colour.map((part) => Math.round(part * 255)).join(' ')})`;

/** Whether it has one colour, which can be another one. A picture has those that it has. */
export const hasColour = (content: RemoteContent): boolean => 'color' in content;

export const recoloured = (content: RemoteContent, color: Rgb): RemoteContent =>
  'color' in content ? { ...content, color } : content;

/** Something that was made once, and can lie on pages any number of times. */
export interface Kin {
  readonly id: number;
  /** The one that it was made from, by giving that another colour. */
  readonly from?: number;
  readonly content: RemoteContent;
  readonly picture: Thumbnail;
}

/** What it was before anybody gave it another colour. All of these are one thing with one name. */
export const originOf = ({ id, from }: Pick<Kin, 'id' | 'from'>): number => from ?? id;

/** The same in that colour, if it was there before. */
export const kinIn = <One extends Kin>(
  made: readonly One[],
  one: Pick<Kin, 'id' | 'from'>,
  colour: Rgb,
): One | undefined =>
  made.find(
    (other) =>
      originOf(other) === originOf(one) &&
      'color' in other.content &&
      other.content.color.every((part, at) => part === colour[at]),
  );

/** Each thing once, as it was last used. */
export function onePerKin<One extends Kin>(made: readonly One[]): One[] {
  const last = new Map<number, One>();
  for (const one of made) last.set(originOf(one), one);
  return [...last.values()];
}
