import type { ToolRunner } from '@pdf-tools/tools';

const STAGES: readonly ToolRunner['stage'][] = [
  'crop',
  'form',
  'header',
  'inspect',
  'redact',
  'sign',
  'text',
];

/** Whether a tool is shown with "stages.tsx". Then it cannot begin without, and its page names that script. */
export const needsStages = ({
  stage,
  cropsPicture,
}: Pick<ToolRunner, 'stage' | 'cropsPicture'>): boolean =>
  cropsPicture === true || STAGES.includes(stage);
