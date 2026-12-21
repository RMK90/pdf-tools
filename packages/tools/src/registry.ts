import { toolContent } from '@pdf-tools/i18n';
import { placeholder } from './placeholder.ts';
import type { ToolDefinition } from './types.ts';
import { findRegistryProblems } from './validate.ts';

/** Every tool on the site. Adding an entry here, and its text in packages/i18n, adds its pages. */
export const tools: readonly ToolDefinition[] = [placeholder];

const problems = findRegistryProblems(tools, toolContent);
if (problems.length > 0) throw new Error(`Invalid tool registry\n${problems.join('\n')}`);
