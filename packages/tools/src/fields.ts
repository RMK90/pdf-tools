import { z } from 'zod';
import type { ShownWhen } from './types.ts';

const COLOUR = '^#[0-9a-f]{6}$';
/** A colour as the browser's own colour field gives it. */
export const colour = z.string().regex(new RegExp(COLOUR));

/** One control of the options panel, as plain data. */
export type OptionField = (
  | {
      readonly type: 'choice';
      readonly name: string;
      readonly choices: readonly string[];
      readonly default: string;
    }
  | {
      readonly type: 'text';
      readonly name: string;
      readonly maxLength: number;
      readonly default: string;
    }
  | { readonly type: 'colour'; readonly name: string; readonly default: string }
  | { readonly type: 'toggle'; readonly name: string; readonly default: boolean }
  | {
      readonly type: 'number';
      readonly name: string;
      readonly min: number;
      readonly max: number;
      readonly isInteger: boolean;
      readonly default: number;
    }
) & {
  readonly shownWhen?: ShownWhen;
  /** Folded away under "More options". */
  readonly isExtra?: true;
  /** Never shown, since the other options leave no choice. It keeps its value. */
  readonly isHidden?: true;
  /** Its choices name languages. That of the page and English come first, and the rest is folded. */
  readonly isByLanguage?: true;
};

interface JsonProperty {
  readonly type?: string;
  readonly enum?: readonly string[];
  readonly default?: unknown;
  readonly pattern?: string;
  readonly maxLength?: number;
  readonly minimum?: number;
  readonly maximum?: number;
}

/**
 * Turns the options schema of a tool into the controls that can set them. Runs while the site is
 * built, so that the page needs no schema library: the controls cannot produce a wrong value.
 */
export function optionFields(schema: z.ZodType): OptionField[] {
  const { type, properties } = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  if (type !== 'object') throw new Error('The options of a tool must be an object');
  return Object.entries(properties ?? {}).map(([name, property]) =>
    toField(name, property as JsonProperty),
  );
}

function toField(name: string, property: JsonProperty): OptionField {
  const { type, minimum: min, maximum: max } = property;
  const value = property.default;
  if (property.enum !== undefined && typeof value === 'string') {
    return { type: 'choice', name, choices: property.enum, default: value };
  }
  if (type === 'string' && typeof value === 'string') {
    if (property.pattern === COLOUR) return { type: 'colour', name, default: value };
    const { maxLength } = property;
    if (maxLength !== undefined) return { type: 'text', name, maxLength, default: value };
  }
  if (type === 'boolean' && typeof value === 'boolean') {
    return { type: 'toggle', name, default: value };
  }
  const isNumber = type === 'integer' || type === 'number';
  if (isNumber && typeof value === 'number' && min !== undefined && max !== undefined) {
    return { type: 'number', name, min, max, isInteger: type === 'integer', default: value };
  }
  throw new Error(
    `The options panel cannot show option "${name}". It needs a default, and must be a choice, a switch, a colour, or a number or text with limits`,
  );
}

/** The names of the options that a tool has in this build, for the texts that belong to one. */
export const optionNames = ({ options }: { readonly options: z.ZodType }): readonly string[] =>
  optionFields(options).map(({ name }) => name);
