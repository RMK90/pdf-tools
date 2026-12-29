import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';

/**
 * The pages of the study docs/studies/ocr.md, and where everything lies. Nothing of it is in git: the
 * public files come from scripts/public-files/fetch.ts, the repaired Arabic pages from S37.
 */
export const main = process.env.MAIN_CHECKOUT ?? 'C:/Users/User/Documents/Projects/pdf-tools';
export const spike = path.join(main, 'spike-files/ocr');
export const pictures = path.join(spike, 'pictures');
export const references = path.join(spike, 'refs');
export const results = path.join(spike, 'results');
export const s37 = path.join(main, 'arabic-check/s37');

const arabic = [
  ['constitution', 'WHO constitution'],
  ['WHA75', 'WHO A75/1'],
  ['WHA76', 'WHO A76/4'],
  ['ca9692ar', 'FAO `ca9692ar`'],
  ['cb4474ar', 'FAO `cb4474ar`'],
  ['p1ar', 'IRS `p1ar`'],
  ['M-618', 'USCIS `M-618-a`'],
  ['pub-450', 'WIPO 450'],
  ['pub-909', 'WIPO 909'],
].map(([key, name]) => ({
  key,
  name,
  set: 'arabic',
  lang: 'ara',
  file: `${s37}/ar/${key}.oneform.pdf`,
  page: 0,
}));

/** Ten others with text of their own: one, two and three columns, tables, a form, numbered lines. */
const others = [
  ['plos', 'PLOS Medicine, 3 columns', 'eng', 'journals-plos-org-plosmedicine', 1],
  ['csf', 'NIST CSWP 29', 'eng', 'NIST-CSWP-29', 4],
  ['court', 'US Supreme Court', 'eng', '21-869', 1],
  ['p17', 'IRS `p17`, 4 columns', 'eng', 'irs-pdf-p17', 3],
  ['w9', 'IRS `fw9`, a form', 'eng', 'irs-pdf-fw9', 0],
  ['cpi', 'BLS `cpi`, a table', 'eng', 'release-pdf-cpi', 9],
  ['bill', 'Bill HR 2, numbered lines', 'eng', 'BILLS-118hr2', 1],
  ['usgs', 'USGS leaflet', 'eng', 'fs20203034', 1],
  ['boe18', 'BOE 2018, Spanish', 'spa', 'BOE-A-2018-16673', 5],
  ['boe78', 'BOE 1978, Spanish', 'spa', 'BOE-A-1978-31229', 5],
].map(([key, name, lang, file, page]) => ({ key, name, set: 'others', lang, file, page }));

/** Real scans among the public files, all English. The reference is a paragraph read from the picture. */
const scans = [
  ['charter', 'UN Charter, a scan', 'eng', 'uncharter', 3],
  ['naca', 'NACA report, a scan', 'eng', '19930091059', 2],
  ['act98', 'UK Act of 1998, a scan', 'eng', 'ukpga-19980042', 3],
].map(([key, name, lang, file, page]) => ({ key, name, set: 'scans', lang, file, page }));

/** Our own Arabic text, printed by Chromium in fonts of Windows: its text is known exactly. */
export const madeFonts = ['Traditional Arabic', 'Arial', 'Sakkal Majalla', 'Tahoma'];
const made = madeFonts.map((font, at) => ({
  key: `made${at + 1}`,
  name: `made, ${font}`,
  set: 'made',
  lang: 'ara',
  file: `${spike}/made/made${at + 1}.pdf`,
  page: 0,
}));

export const pages = [...arabic, ...made, ...others, ...scans];
export const sizes = [150, 200, 300];
/** "photo" is made for one size only: it costs a run of every engine. */
export const states = ['clean', 'bad', 'photo'];
export const PHOTO_DPI = 200;

/** Every picture as [page, dpi, state], after the filters of the command line: --set, --page, --dpi, --state. */
export function chosen(argv = process.argv.slice(2)) {
  const asked = (name) =>
    argv
      .find((one) => one.startsWith(`--${name}=`))
      ?.slice(name.length + 3)
      .split(',');
  const [set, key, dpi, state] = ['set', 'page', 'dpi', 'state'].map(asked);
  return pages
    .filter((page) => (!set || set.includes(page.set)) && (!key || key.includes(page.key)))
    .flatMap((page) =>
      sizes
        .filter((size) => !dpi || dpi.includes(String(size)))
        .flatMap((size) =>
          states
            .filter((one) => !state || state.includes(one))
            .filter((one) => one !== 'photo' || size === PHOTO_DPI)
            .map((one) => ({ page, dpi: size, state: one, id: `${page.key}-${size}-${one}` })),
        ),
    );
}

const publicFiles = path.join(main, 'public-files');

/** A public file is named by a part of its long name. */
export function openDocument({ file }) {
  const isPath = file.includes('/');
  const name = isPath ? file : readdirSync(publicFiles).find((one) => one.includes(file));
  if (name === undefined) throw new Error(`${file} is not among the public files`);
  const bytes = readFileSync(isPath ? file : path.join(publicFiles, name));
  return mupdf.Document.openDocument(bytes, 'application/pdf');
}

export const openPage = (page) => openDocument(page).loadPage(page.page);
