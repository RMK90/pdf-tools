import type { FrameTool } from '@pdf-tools/tools';
import { takesType } from '@pdf-tools/ui';

type Taking = Pick<FrameTool, 'id' | 'accepts' | 'multiFile'>;

/** The tools to go on with, for results of these types. Several files need a tool that takes several. */
export function nextTools<Tool extends Taking>(
  { next }: Pick<FrameTool, 'next'>,
  tools: readonly Tool[],
  types: readonly string[],
): Tool[] {
  if (types.length === 0) return [];
  return next
    .flatMap((id) => tools.find((tool) => tool.id === id) ?? [])
    .filter(({ multiFile }) => multiFile || types.length === 1)
    .filter(({ accepts }) => types.every((type) => takesType(accepts, type)));
}
