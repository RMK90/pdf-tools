import { createServer } from 'node:http';
import { documentHeaders } from '../../../apps/tool-frame/src/headers.ts';
import { shellPolicy } from '../../../apps/web/src/lib/headers.ts';

/** What the frame of a tool page may do today: apps/web/src/components/ToolPage.astro. */
export const OURS = 'allow-scripts allow-same-origin allow-downloads';

/** The sandboxes that are compared. "none" has no sandbox at all. */
export const SANDBOXES = {
  ours: OURS,
  modals: `${OURS} allow-modals`,
  popups: `${OURS} allow-popups`,
  escape: `${OURS} allow-popups allow-popups-to-escape-sandbox`,
  none: undefined,
};

/** A page of paper with a word on it that a reader of the printed file can look for. */
const sheets = (count) =>
  Array.from({ length: count }, (_, at) => `<section>FRAMESHEET${String(at + 1)}</section>`).join(
    '',
  );

const TYPES = { css: 'text/css', html: 'text/html; charset=utf-8', pdf: 'application/pdf' };

async function serve(files, headers) {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const found = files()[pathname];
    const type = TYPES[pathname.split('.')[1] ?? 'html'] ?? 'text/plain';
    response.writeHead(found === undefined ? 404 : 200, { ...headers(), 'content-type': type });
    response.end(found);
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return {
    origin: `http://localhost:${String(server.address().port)}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

/**
 * Two origins of this computer with the headers that our code writes for both. Nothing here changes a
 * header or a sandbox of the site. "nests" lets the page of the tool hold frames, which our policy
 * forbids, and "pdf" is a file that the tool origin serves as /file.pdf.
 */
export async function site(
  sandbox,
  { nests = false, toolStyle = '', shellStyle = '', pdf, count = 3 } = {},
) {
  const origins = { shell: '', tool: '' };
  const tool = await serve(
    () => ({
      '/': `<!doctype html><title>Tool</title><link rel="stylesheet" href="/tool.css"><button>Work</button>${sheets(count)}`,
      '/inner': '<!doctype html><title>Inner</title><button>Inner</button><p>INNERSHEET</p>',
      '/tool.css': toolStyle,
      '/file.pdf': pdf,
    }),
    () => {
      const headers = documentHeaders(origins);
      const policy = headers['Content-Security-Policy'];
      return nests
        ? {
            ...headers,
            'Content-Security-Policy': `${policy.replace(/frame-ancestors [^;\s]+/, "$& 'self'")}; frame-src 'self' blob:`,
          }
        : headers;
    },
  );
  const attribute = sandbox === undefined ? '' : ` sandbox="${sandbox}"`;
  const shell = await serve(
    () => ({
      '/': `<!doctype html><title>Shell</title><link rel="stylesheet" href="/shell.css"><h1>SHELLHEADING</h1><iframe src="${origins.tool}/"${attribute} width="900" height="600"></iframe><p>SHELLFOOT</p>`,
      '/other': '<!doctype html><title>Other</title>',
      '/shell.css': shellStyle,
    }),
    () => ({ 'Content-Security-Policy': shellPolicy({ origins, flags: { ads: false } }) }),
  );
  origins.shell = shell.origin;
  origins.tool = tool.origin;
  return {
    ...origins,
    close: () => {
      shell.close();
      tool.close();
    },
  };
}
