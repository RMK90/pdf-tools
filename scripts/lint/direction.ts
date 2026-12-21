import postcss from 'postcss';

export interface DirectionProblem {
  line: number;
  text: string;
}

const SIZE = String.raw`(?:\d|auto$|full$|px$|\[|\()`;

/** Tailwind utilities tied to the left or right side, without variants and "!" markers. */
const PHYSICAL_CLASS = new RegExp(
  [
    String.raw`^-?(?:scroll-)?[mp][lr]-${SIZE}`,
    String.raw`^-?(?:left|right)-${SIZE}`,
    String.raw`^(?:text|float|clear)-(?:left|right)$`,
    String.raw`^rounded-(?:l|r|tl|tr|bl|br)(?:-|$)`,
    String.raw`^border-[lr](?:-|$)`,
    String.raw`^(?:origin|object|bg|mask)-(?:(?:top|bottom)-)?(?:left|right)(?:-(?:top|bottom))?$`,
    String.raw`^bg-(?:gradient|linear)-to-(?:l|r|tl|tr|bl|br)$`,
  ].join('|'),
);

const PHYSICAL_PROPERTY = /^(?!--)(?:.*-)?(?:left|right)(?:-|$)/i;
const SIDED_VALUE_PROPERTY =
  /^(?:text-align(?:-last)?|float|clear|(?:transform|perspective)-origin|(?:object|background|mask)-position)$/i;

/** Finds class names and CSS that would not mirror in a right-to-left page. */
export function findPhysicalDirections(source: string, filename: string): DirectionProblem[] {
  if (filename.endsWith('.css')) return checkCss(source, 0);

  const problems: DirectionProblem[] = [];
  let rest = source;
  if (filename.endsWith('.astro')) {
    rest = rest.replace(
      /(<style\b[^>]*>)([\s\S]*?)<\/style>/g,
      (block, open: string, css: string, at: number) => {
        problems.push(...checkCss(css, lineAt(source, at + open.length) - 1));
        return block.replace(/[^\n]/g, ' ');
      },
    );
    for (const match of rest.matchAll(/\bstyle=(["'])(.*?)\1/gs)) {
      problems.push(...checkCss(`a{${match[2] ?? ''}}`, lineAt(source, match.index) - 1));
    }
  }
  problems.push(...checkClasses(rest, 0));
  return problems.sort((a, b) => a.line - b.line);
}

function checkClasses(text: string, linesBefore: number): DirectionProblem[] {
  return [...text.matchAll(/[^\s"'`<>=;{}]+/g)].flatMap((match) => {
    const name = match[0].replace(/^.*:/, '').replace(/^!|!$/g, '');
    return PHYSICAL_CLASS.test(name)
      ? [{ line: linesBefore + lineAt(text, match.index), text: name }]
      : [];
  });
}

function checkCss(css: string, linesBefore: number): DirectionProblem[] {
  const problems: DirectionProblem[] = [];
  const root = postcss.parse(css);
  root.walkDecls(({ prop, value, source }) => {
    const sided = SIDED_VALUE_PROPERTY.test(prop) && /\b(?:left|right)\b/i.test(value);
    if (PHYSICAL_PROPERTY.test(prop) || sided) {
      problems.push({
        line: linesBefore + (source?.start?.line ?? 1),
        text: `${prop}: ${value}`,
      });
    }
  });
  root.walkAtRules('apply', ({ params, source }) => {
    problems.push(...checkClasses(params, linesBefore + (source?.start?.line ?? 1) - 1));
  });
  return problems;
}

function lineAt(text: string, index: number): number {
  return text.slice(0, index).split('\n').length;
}
