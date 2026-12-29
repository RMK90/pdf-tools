import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { files } from './paths.mjs';

/**
 * ZetaOffice's data file without the fonts that a converter does not need. The descriptions of its
 * windows (*.ui) must stay: without them it does not open a file. Goes into spike-files/office/zeta-small. Try it: run.mjs --engine=zeta --small
 */
const KEPT_FONTS =
  /(Carlito|Caladea|LiberationSans-|LiberationSerif|LiberationMono|Amiri-|NotoNaskhArabic-(Regular|Bold)|Scheherazade|opens___|OpenSymbol|DejaVuSans(-Bold)?\.)/;
const { files: list, ...rest } = JSON.parse(
  readFileSync(path.join(files, 'zeta', 'soffice.data.js.metadata'), 'utf8'),
);
const data = readFileSync(path.join(files, 'zeta', 'soffice.data'));
const isFont = (name) => /\.(ttf|otf|ttc|pfb)$/i.test(name);
const kept = list.filter(({ filename }) => !isFont(filename) || KEPT_FONTS.test(filename));
let at = 0;
const moved = kept.map(({ filename, start, end }) => ({
  filename,
  start: at,
  end: (at += end - start),
}));
const small = Buffer.concat(kept.map(({ start, end }) => data.subarray(start, end)));
const out = path.join(files, 'zeta-small');
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, 'soffice.data'), small);
writeFileSync(
  path.join(out, 'soffice.data.js.metadata'),
  JSON.stringify({ ...rest, files: moved, remote_package_size: at }),
);
const packed = brotliCompressSync(small, {
  params: {
    [constants.BROTLI_PARAM_QUALITY]: 11,
    [constants.BROTLI_PARAM_LGWIN]: 24,
    [constants.BROTLI_PARAM_SIZE_HINT]: at,
  },
});
console.log(
  `${list.length} files, ${data.length} bytes; kept ${kept.length} files, ${at} bytes, ${packed.length} with Brotli`,
);
const fonts = moved.filter(({ filename }) => isFont(filename));
console.log(
  `fonts kept: ${fonts.length}, ${fonts.reduce((all, { start, end }) => all + end - start, 0)} bytes`,
);
