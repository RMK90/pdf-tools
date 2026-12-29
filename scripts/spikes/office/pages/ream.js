import { Ream, localFontProvider } from '/ream/ream.js';

/**
 * Reamkit: a converter in plain JavaScript, no WebAssembly. By itself it fetches fonts from a CDN,
 * which hard rule 9 forbids, so every font it asks for is answered here from our own files.
 */
const FAMILIES = [
  [/calibri|carlito/i, 'Carlito'],
  [/cambria|caladea/i, 'Caladea'],
  [/times|serif/i, 'LiberationSerif'],
  [/courier|mono/i, 'LiberationMono'],
];
const ARABIC = /arabic|sakkal|majalla/i;
let asked = [];
const ours = {
  id: 'ours',
  async resolve({ family, script, bold, italic }) {
    asked.push(family ?? script ?? 'default');
    let face;
    if (script === 'arabic' || ARABIC.test(family ?? ''))
      face = `NotoNaskhArabic-${bold ? 'Bold' : 'Regular'}`;
    else if (script) return { kind: 'none' };
    else {
      const name =
        FAMILIES.find(([pattern]) => pattern.test(family ?? ''))?.[1] ?? 'LiberationSans';
      face = `${name}-${bold ? 'Bold' : ''}${italic ? 'Italic' : ''}${bold || italic ? '' : 'Regular'}`;
    }
    const response = await fetch(`/fonts/${face}.ttf`);
    if (!response.ok) throw new Error(`no font ${face}`);
    return {
      kind: 'bytes',
      bytes: new Uint8Array(await response.arrayBuffer()),
      faceName: face,
      providerId: 'ours',
    };
  },
};
globalThis.engine = {
  start: async () => undefined,
  async convert(name, bytes) {
    asked = [];
    const local = new URLSearchParams(location.search).has('local') ? [localFontProvider()] : [];
    const { bytes: result, losses } = await Ream.parse(bytes).convertWithReport('pdf', {
      fontProviders: [...local, ours],
    });
    console.log(`${name}: asked for ${[...new Set(asked)].join(', ')}`);
    for (const loss of losses)
      console.log(
        `${name}: ${loss.severity} ${loss.feature} ${loss.detail ?? loss.message ?? JSON.stringify(loss)}`,
      );
    return result;
  },
  memory: () => null,
};
