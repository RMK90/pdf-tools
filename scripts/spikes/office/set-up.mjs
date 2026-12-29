import path from 'node:path';
import { files } from './paths.mjs';
import { ISOLATION, serve, toolHeaders } from './server.mjs';

/** The tool origin with one engine, and a shell around it. The options are those of run.mjs. */
export async function setUp({
  engine,
  place = 'frame',
  policy: policyName = 'patched',
  isolation: asked,
  small = false,
}) {
  const isolation = asked ?? (place === 'frame' ? 'dip' : 'classic');
  const policy = (text) => {
    if (!['eval', 'open'].includes(policyName)) return text;
    const evaluating = text.replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'");
    return policyName === 'eval'
      ? evaluating
      : evaluating.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'");
  };

  // The editors of OnlyOffice load their parts from addresses relative to this folder.
  const start =
    engine === 'x2t-editor' ? '/euro/web-apps/apps/documenteditor/main/spike.html' : '/';
  let shell;
  const tool = await serve({
    mounts: Object.fromEntries([
      ['/pages/', path.join(import.meta.dirname, 'pages')],
      ...['zeta', 'zetajs', 'matbee', 'made', 'real', 'x2t', 'euro', 'ream', 'fonts'].map(
        (each) => [`/${each}/`, path.join(files, each)],
      ),
    ]),
    pages: {
      [start]: `<!doctype html><body><script type="module" src="/pages/${engine}.js"></script>`,
    },
    instead: {
      ...(small && {
        '/zeta/soffice.data': path.join(files, 'zeta-small', 'soffice.data'),
        '/zeta/soffice.data.js.metadata': path.join(
          files,
          'zeta-small',
          'soffice.data.js.metadata',
        ),
      }),
      ...(policyName === 'patched' && {
        '/zeta/soffice.js': path.join(files, 'zeta-no-eval', 'soffice.js'),
        '/matbee/wasm/soffice.js': path.join(files, 'matbee-no-eval', 'soffice.js'),
      }),
    },
    headers: () => toolHeaders(shell?.origin ?? "'none'", isolation, policy),
  });
  shell = await serve({
    mounts: {},
    pages: {
      '/': `<!doctype html><iframe src="${tool.origin}${start}" sandbox="allow-scripts allow-same-origin allow-downloads" allow="local-fonts" width="900" height="600"></iframe>`,
    },
    headers: () => ISOLATION.none,
  });
  return { tool, shell, address: place === 'frame' ? shell.origin : tool.origin + start };
}

/** Runs in the frame: collects the fonts to hand over, then starts the engine. */
export async function startWith([choice, families]) {
  const bytes = async (address) => new Uint8Array(await (await fetch(address)).arrayBuffer());
  const fonts = [];
  if (choice === 'local') {
    const names = new Set();
    for (const face of await queryLocalFonts()) {
      if (!families.includes(face.family)) continue;
      const data = new Uint8Array(await (await face.blob()).arrayBuffer());
      fonts.push({ filename: `local-${face.postscriptName}.ttf`, data });
      names.add(face.family);
    }
    console.log(`${fonts.length} installed fonts handed over: ${[...names].join(', ')}`);
  }
  if (choice === 'mapped')
    fonts.push({ filename: 'fc_local.conf', data: await bytes('/pages/nearest.conf') });
  await engine.start(fonts);
}
export const OFFICE_FONTS = [
  'Calibri',
  'Cambria',
  'Arial',
  'Times New Roman',
  'Traditional Arabic',
  'Simplified Arabic',
  'Sakkal Majalla',
];
