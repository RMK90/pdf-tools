/**
 * Lines with numbers and signs in Arabic text, and the other way round, whose order is easily wrong. Each is
 * held against what browsers show ("e2e/mixed-lines.spec.ts").
 */
export interface MixedLines {
  readonly direction: 'ltr' | 'rtl';
  /** One paragraph, as it is broken. Between two lines stands a blank that nobody sees. */
  readonly lines: readonly string[];
}

const SAMPLES = [
  '2026-17',
  '2026–2027',
  '12/05/2026',
  '2026-05-12',
  '+962 6 123',
  '10%',
  '-5',
  '12.5-14.5',
  'A-4',
  'ISO 9001-2',
  '12:30',
  '$12.50',
  '(12)',
  '1 + 2 = 3',
  '٢٠٢٦-١٧',
  '١٢/٠٥/٢٠٢٦',
  '١٠٪',
  'a@b.com',
  '[PDF] 3',
];

export const mixedLines: readonly MixedLines[] = [
  ...SAMPLES.flatMap((sample): MixedLines[] => [
    { direction: 'rtl', lines: [`قبل ${sample} بعد`] },
    { direction: 'rtl', lines: [`${sample} بعد`] },
    { direction: 'rtl', lines: [`قبل ${sample}`] },
    { direction: 'rtl', lines: ['هذا سطر أول طويل', `${sample} بعد`] },
    { direction: 'rtl', lines: ['هذا سطر أول PDF', `${sample} بعد`] },
    { direction: 'ltr', lines: [`Name محمد ${sample} end`] },
    { direction: 'ltr', lines: ['First words محمد', `${sample} end`] },
  ]),
  { direction: 'rtl', lines: ['من 2026-17 إلى 2027-18، أي 10% و +5', '(12) ثم 3-4'] },
];
