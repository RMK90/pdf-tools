import { strictTransport, type SiteConfig } from '@pdf-tools/config';
import type { Settings, Target } from './targets.ts';

/**
 * Finds out whether the settings of the domain at Cloudflare leave the files of the site alone,
 * from what a small page of static files looks like once it is served there. zone-probe.ts puts
 * that page up and takes it down again.
 */
export interface Answer {
  readonly status: number;
  /** Names in lower case. */
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly body: string;
}
export interface Answers {
  /** The page over plain http. */
  readonly plain: Answer;
  readonly page: Answer;
  readonly script: Answer;
}
/** Unclear: the host answered with an error of its own, which says nothing about the setting. */
export type Result = 'right' | 'unclear' | 'wrong';
export interface Line {
  readonly setting: string;
  readonly result: Result;
  /** Where to change it, as docs/LAUNCH.md says. */
  readonly menu: string;
  readonly change: string;
}

export const worst = (results: readonly Result[]): Result =>
  (['wrong', 'unclear'] as const).find((result) => results.includes(result)) ?? 'right';
const rightIf = (is: boolean): Result => (is ? 'right' : 'wrong');

/** Beside the pages of the public site, and a Worker of its own. */
export function probeTarget({ SHELL_ORIGIN }: Settings): Target & { readonly host: string } {
  if (SHELL_ORIGIN === undefined) throw new Error('SHELL_ORIGIN is not set');
  const shell = new URL(SHELL_ORIGIN).hostname;
  if (!shell.startsWith('www.')) throw new Error(`${shell} does not start with "www."`);
  const host = shell.replace(/^www\./, 'probe.');
  return { worker: 'pdf-tools-probe', origin: `https://${host}`, host, folder: (name) => name };
}

/** One page that holds something for every setting to change. */
export function probeFiles(config: Pick<SiteConfig, 'operator' | 'siteEnv'>) {
  const { contactEmail } = config.operator;
  return {
    'index.html': `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Check of settings</title>
<script src="/probe.js"></script>
</head>
<body>
<p>A check of settings. It is removed again in a few minutes.</p>
<p>Address as text: ${contactEmail}</p>
<p>Address as a link: <a href="mailto:${contactEmail}">${contactEmail}</a></p>
<script>document.documentElement.dataset.inline = 'yes';</script>
</body>
</html>
`,
    'probe.js': `document.documentElement.dataset.external = 'yes';\n`,
    _headers: [
      '/*',
      '  X-Robots-Tag: noindex, nofollow',
      ...Object.entries(strictTransport(config)).map(([name, value]) => `  ${name}: ${value}`),
      '',
    ].join('\n'),
  } as const;
}

/** What each setting leaves behind in a page that it rewrites. */
const TRACES = {
  email: /email-protection|__cf_email__|data-cfemail|email-decode/,
  analytics: /cloudflareinsights|data-cf-beacon/,
  rocket: /rocket-loader|type="[0-9a-f]+-text\/javascript"/,
};

/** One line for each setting, and one for changes that belong to none of them. */
export function judgeZone(
  { plain, page, script }: Answers,
  files: ReturnType<typeof probeFiles>,
  { origin }: Pick<Target, 'origin'>,
  config: Pick<SiteConfig, 'siteEnv'>,
): Line[] {
  const redirects = [301, 308].includes(plain.status) && plain.headers.location === `${origin}/`;
  const secure = [page, script];
  const reports = [plain, ...secure].some(({ headers }) =>
    ['nel', 'report-to'].some((name) => headers[name] !== undefined),
  );
  const [email, analytics, rocket] = [TRACES.email, TRACES.analytics, TRACES.rocket].map((trace) =>
    trace.test(page.body),
  );
  const isKnown = email === true || analytics === true || rocket === true;
  const https = strictTransport(config)['Strict-Transport-Security'];
  const asUploaded =
    secure.every(
      ({ status, headers }) => status === 200 && headers['strict-transport-security'] === https,
    ) &&
    script.body === files['probe.js'] &&
    (isKnown || page.body === files['index.html']);
  return [
    {
      setting: 'Always Use HTTPS',
      result: plain.status >= 500 ? 'unclear' : rightIf(redirects),
      menu: 'SSL/TLS, Edge Certificates',
      change: 'turn it on',
    },
    {
      setting: 'Email Address Obfuscation',
      result: rightIf(email !== true),
      menu: 'Security, Settings',
      change: 'turn it off',
    },
    {
      setting: 'Web Analytics',
      result: rightIf(analytics !== true),
      menu: 'Analytics & Logs, Web Analytics',
      change: 'disable the automatic setup for this domain',
    },
    {
      setting: 'Rocket Loader',
      result: rightIf(rocket !== true),
      menu: 'Speed, Optimization',
      change: 'turn it off',
    },
    {
      setting: 'Network Error Logging',
      result: rightIf(!reports),
      menu: 'Network',
      change: 'turn it off',
    },
    {
      setting: 'Files as uploaded',
      result: rightIf(asUploaded),
      menu: 'none known',
      change: 'compare what is served with what was uploaded, see scripts/deploy/zone-check.ts',
    },
  ];
}
