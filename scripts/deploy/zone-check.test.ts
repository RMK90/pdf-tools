import { loadSiteConfig } from '@pdf-tools/config';
import { exampleProduction, exampleSettings } from '@pdf-tools/config/example';
import { describe, expect, test } from 'vitest';
import { judgeZone, probeFiles, probeTarget, worst, type Answers } from './zone-check.ts';

const target = probeTarget({ ...exampleSettings, SHELL_ORIGIN: 'https://www.pdf-tools.example' });
const config = loadSiteConfig(exampleProduction);
const files = probeFiles(config);
const page = files['index.html'];
const https = 'max-age=31536000';

/** What a zone with the right settings answers. */
const good: Answers = {
  plain: { status: 301, headers: { location: `${target.origin}/` }, body: '' },
  page: { status: 200, headers: { 'strict-transport-security': https }, body: page },
  script: {
    status: 200,
    headers: { 'strict-transport-security': https },
    body: files['probe.js'],
  },
};
const served = (body: string, headers: Record<string, string> = {}): Answers => ({
  ...good,
  page: { ...good.page, body, headers: { ...good.page.headers, ...headers } },
});
const wrong = (answers: Answers) =>
  judgeZone(answers, files, target, config).filter(({ result }) => result !== 'right');

describe('the probe', () => {
  test('answers at a name of its own beside the pages, from a Worker of its own', () => {
    expect(target.host).toBe('probe.pdf-tools.example');
    expect(target.origin).toBe('https://probe.pdf-tools.example');
    expect(target.worker).toBe('pdf-tools-probe');
  });

  test('refuses a site without a name that starts with "www"', () => {
    expect(() => probeTarget({ SHELL_ORIGIN: 'https://pdf-tools.example' })).toThrow(/www/);
    expect(() => probeTarget({})).toThrow(/SHELL_ORIGIN/);
  });

  test('holds what each setting would change, and stays out of search results', () => {
    const { contactEmail } = config.operator;
    expect(page).toContain(`<a href="mailto:${contactEmail}">${contactEmail}</a>`);
    expect(page.replace(/<a .*?<\/a>/, '')).toContain(contactEmail);
    expect(page).toContain('<script src="/probe.js"></script>');
    expect(page).toMatch(/<script>[^<]+<\/script>/);
    expect(page).toMatch(/<body>[\s\S]+<\/body>/);
    expect(files._headers).toContain('X-Robots-Tag: noindex, nofollow');
    expect(files._headers).toContain(`Strict-Transport-Security: ${https}`);
  });
});

describe('the answers of a zone', () => {
  test('with the right settings, every line is right', () => {
    expect(wrong(good)).toEqual([]);
    expect(judgeZone(good, files, target, config)).toHaveLength(5);
  });

  test.each([
    [
      'Always Use HTTPS',
      { ...good, plain: { status: 200, headers: {}, body: page } },
      'SSL/TLS, Edge Certificates',
    ],
    [
      'Email Address Obfuscation',
      served(
        page
          .replace(
            /<a .*?<\/a>/,
            '<a href="/cdn-cgi/l/email-protection#0c6f63"><span class="__cf_email__" data-cfemail="0c6f63">[email&#160;protected]</span></a>',
          )
          .replace(
            '</body>',
            '<script data-cfasync="false" src="/cdn-cgi/scripts/5c5dd728/cloudflare-static/email-decode.min.js"></script></body>',
          ),
      ),
      'Security, Settings',
    ],
    [
      'Web Analytics',
      served(
        page.replace(
          '</body>',
          // Recorded on unseenkit.com on 2026-12-24, without its token and checksum.
          `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092" integrity="sha512-0" data-cf-beacon='{"version":"2024.11.0","token":"0","r":1,"spa":2}' crossorigin="anonymous"></script>\n</body>`,
        ),
      ),
      'Analytics & Logs, Web Analytics',
    ],
    [
      'Rocket Loader',
      served(
        page
          .replaceAll('<script', '<script type="0123456789abcdef-text/javascript"')
          .replace(
            '</body>',
            '<script src="/cdn-cgi/scripts/7d0fa10a/cloudflare-static/rocket-loader.min.js" data-cf-settings="0123456789abcdef-|49" defer></script></body>',
          ),
      ),
      'Speed, Optimization',
    ],
  ])('%s set wrong is found, alone, with its menu', (setting, answers, menu) => {
    const found = wrong(answers);
    expect(found.map((line) => line.setting)).toEqual([setting]);
    expect(found[0]?.menu).toBe(menu);
  });

  test('reports of failed connections to Cloudflare are accepted, and the privacy page names them', () => {
    // Recorded on unseenkit.com on 2026-12-24, without the signature in the address.
    const headers = {
      nel: '{"report_to":"cf-nel","success_fraction":0.0,"max_age":604800}',
      'report-to':
        '{"group":"cf-nel","max_age":604800,"endpoints":[{"url":"https://b.nel.cloudflare.com/report?s=0"}]}',
    };
    expect(wrong(served(page, headers))).toEqual([]);
  });

  test('two wrong settings are both found', () => {
    const { page: rewritten } = served(page.replace('</body>', '<i>rocket-loader</i></body>'));
    const answers = { ...good, page: rewritten, plain: { status: 200, headers: {}, body: '' } };
    expect(wrong(answers).map(({ setting }) => setting)).toEqual([
      'Always Use HTTPS',
      'Rocket Loader',
    ]);
  });

  test('a change that belongs to no known setting is not passed over', () => {
    expect(wrong(served(page.replace('<p>', '<p >'))).map(({ setting }) => setting)).toEqual([
      'Files as uploaded',
    ]);
    expect(
      wrong({ ...good, script: { ...good.script, body: '1' } }).map(({ setting }) => setting),
    ).toEqual(['Files as uploaded']);
  });

  test('a redirect that leads elsewhere, or a page without the https rule, is wrong', () => {
    const elsewhere = { ...good.plain, headers: { location: 'https://other.example/' } };
    expect(wrong({ ...good, plain: elsewhere }).map(({ setting }) => setting)).toEqual([
      'Always Use HTTPS',
    ]);
    const without = { ...good, page: { ...good.page, headers: {} } };
    expect(wrong(without).map(({ setting }) => setting)).toEqual(['Files as uploaded']);
  });

  test('an error of the host over plain http settles nothing', () => {
    // Recorded on unseenkit.com on 2026-12-24, seconds after the page was put up.
    const plain = { status: 500, headers: {}, body: 'error code: 1104\n' };
    expect(wrong({ ...good, plain }).map(({ setting, result }) => [setting, result])).toEqual([
      ['Always Use HTTPS', 'unclear'],
    ]);
  });

  test('of several looks, the worst counts', () => {
    expect(worst(['right', 'right'])).toBe('right');
    expect(worst(['right', 'unclear'])).toBe('unclear');
    expect(worst(['unclear', 'wrong', 'right'])).toBe('wrong');
  });
});
