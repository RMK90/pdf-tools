import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * The local page on which the owner sees each screen of the design beside what was built: one file without a request to
 * anywhere. What is written under the pictures comes from notes.json beside them, which this makes when it is missing.
 */
interface Screen {
  readonly id: string;
  readonly title: string;
  /** In spike-files/design, where the design has this screen. */
  readonly mockup?: string;
  readonly isPhone?: true;
  readonly isTall?: true;
  /** The picture of Acrobat, where several screens show the same step. */
  readonly acrobat?: string;
}
const SCREENS: readonly Screen[] = [
  { id: 'D-sign', title: 'Desktop: a signature, placed and selected', mockup: 'editor/D-sign' },
  { id: 'D-mark', title: 'Desktop: words selected, comments open', mockup: 'editor/D-mark' },
  { id: 'D-pages', title: 'Desktop: organise pages', mockup: 'editor/D-pages' },
  { id: 'D-save', title: 'Desktop: before saving', mockup: 'editor/D-save' },
  ...(
    [
      ['P-read', 'Phone: reading', 'P-read'],
      ['P-sign', 'Phone: a signature, placed and selected', 'D-sign'],
      ['P-pad', 'Phone: drawing a signature', 'P-pad'],
      ['P-mark', 'Phone: highlighting', 'D-mark'],
      ['P-pages', 'Phone: pages', 'D-pages'],
    ] as const
  ).map(([id, title, acrobat]) => ({
    ...{ id, title, acrobat, mockup: `editor/${id}` },
    isPhone: true as const,
  })),
  { id: 'P-look', title: 'Phone: colour, thickness and fill of a shape', isPhone: true },
  { id: 'home-desktop', title: 'Home page: desktop', mockup: 'home/home-desktop', isTall: true },
  {
    ...{ id: 'home-phone', title: 'Home page: phone', mockup: 'home/home-phone' },
    ...{ isPhone: true, isTall: true },
  },
  {
    ...{ id: 'home-arabic', title: 'Home page: Arabic', mockup: 'home/home-arabic-layout' },
    isTall: true,
  },
  ...(
    [
      ['drop-pdf', 'Any file: a PDF with text'],
      ['drop-scan', 'Any file: a scanned PDF'],
      ['drop-photo', 'Any file: a photo'],
      ['drop-zip', 'Any file: a ZIP'],
    ] as const
  ).map(([id, title]) => ({
    ...{ id, title, mockup: 'home/any-file-drop' },
    isTall: true as const,
  })),
];

interface Note {
  /** What a look at the pair came to. */
  state: 'open' | 'right' | 'close' | 'wrong' | 'added';
  /** What differs, and why. */
  differs: { what: string; why: string }[];
  /** On the picture of Acrobat, or why there is none. */
  acrobat: string;
  /** On the picture of the design itself. */
  design?: string;
}
export type Notes = { intro: string[] } & { screens: Record<string, Note> };

const STATES: Record<Note['state'], string> = {
  open: 'Not compared yet',
  right: 'As designed',
  close: 'Small differences',
  wrong: 'Has a fault to mend',
  added: 'Not in the design',
};
const escape = (words: string) =>
  words.replace(/[&<>"]/g, (one) => `&#${String(one.charCodeAt(0))};`);

const COLUMNS = [
  ['design', 'The design'],
  ['built', 'Built, English'],
  ['builtAr', 'Built, Arabic'],
  ['before', 'Before (S46)'],
  ['acrobat', 'Acrobat'],
] as const;

function section(out: string, screen: Screen, note: Note): string {
  const { id, title, mockup, isPhone, isTall, acrobat = id } = screen;
  mkdirSync(path.join(out, 'design'), { recursive: true });
  const design = `design/${path.basename(mockup ?? id)}.png`;
  if (mockup !== undefined && !existsSync(path.join(out, design)))
    copyFileSync(path.join(out, '../design', `${mockup}.png`), path.join(out, design));
  const pictures: Record<(typeof COLUMNS)[number][0], string> = {
    design,
    built: `built/${id}-en.png`,
    builtAr: `built/${id}-ar.png`,
    before: `before/${id}-${id === 'home-arabic' ? 'ar' : 'en'}.png`,
    acrobat: `acrobat/${acrobat}.png`,
  };
  const there = COLUMNS.filter(([name]) => existsSync(path.join(out, pictures[name])));
  const isMissing = !there.some(([name]) => name === 'built' || name === 'builtAr');
  const figures = there.map(
    ([name, label]) =>
      `<figure data-of="${name}"><button type="button" class="large"><img src="${pictures[name]}" alt="${escape(`${title}. ${label}`)}" loading="lazy"></button><figcaption>${label}</figcaption></figure>`,
  );
  if (isMissing)
    figures.splice(
      1,
      0,
      '<figure data-of="built"><p class="missing">Not built yet</p><figcaption>Built</figcaption></figure>',
    );
  const differs = note.differs
    .map(({ what, why }) => `<li><b>${escape(what)}</b> ${escape(why)}</li>`)
    .join('');
  const others = there.filter(([name]) => name !== 'design');
  const hasBoth = mockup !== undefined && others.length > 0;
  const over = hasBoth
    ? `<div class="over" hidden><label>Left: the design. Right: <select>${others.map(([name, label]) => `<option value="${pictures[name]}">${label}</option>`).join('')}</select></label>
<div class="stack"><img src="${design}" alt="" loading="lazy"><img class="top" src="${others[0] ? pictures[others[0][0]] : ''}" alt="" loading="lazy"><i></i></div>
<input type="range" min="0" max="100" value="50" aria-label="How much of the design is seen"></div>`
    : '';
  return `<section id="${id}" class="${isPhone ? 'phone' : 'desktop'}${isTall ? ' tall' : ''}">
<header><h2>${escape(title)}</h2><span class="state" data-state="${note.state}">${STATES[note.state]}</span>
${hasBoth ? '<div class="switch"><button type="button" aria-pressed="true" data-view="beside">Side by side</button><button type="button" aria-pressed="false" data-view="over">Over one another</button></div>' : ''}</header>
<div class="row">${figures.join('')}</div>${over}
<div class="notes"><div><h3>What differs, and why</h3>${differs ? `<ul>${differs}</ul>` : '<p>Nothing written yet.</p>'}${note.design ? `<p>${escape(note.design)}</p>` : ''}</div>
<div><h3>Acrobat</h3><p>${escape(note.acrobat || 'Nothing written yet.')}</p></div></div></section>`;
}

const STYLE = `
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#f3f4f6;color:#111827}
body>header,main{max-width:1720px;margin:0 auto;padding:24px}h1{margin:0 0 8px;font-size:28px}h2{margin:0;font-size:20px}h3{margin:0 0 4px;font-size:15px}
nav{position:sticky;top:0;z-index:2;background:#0b1220;padding:8px 24px;display:flex;gap:4px;overflow-x:auto}
nav a{color:#fff;text-decoration:none;font-size:14px;padding:8px 10px;border-radius:8px;white-space:nowrap}nav a:hover{background:#334155}
section{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:20px;margin-bottom:24px;scroll-margin-top:64px}
section>header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px}
.state{font-size:13px;font-weight:600;padding:3px 10px;border-radius:99px;background:#e5e7eb}
.state[data-state=right]{background:#d1fae5;color:#065f46}.state[data-state=close]{background:#fef3c7;color:#78350f}.state[data-state=wrong]{background:#fee2e2;color:#991b1b}
.switch{margin-inline-start:auto;display:flex;background:#f3f4f6;border-radius:10px;padding:3px}
button{font:inherit;cursor:pointer}.switch button{border:0;background:none;padding:8px 14px;border-radius:8px;font-size:14px}.switch [aria-pressed=true]{background:#fff;font-weight:600;box-shadow:0 1px 3px #0003}
.row{display:grid;gap:16px;grid-template-columns:repeat(2,1fr)}.phone .row{grid-template-columns:repeat(5,1fr)}.tall .row{grid-template-columns:repeat(4,1fr)}
@media(max-width:900px){.row,.phone .row,.tall .row{grid-template-columns:repeat(2,1fr)}}
.row[hidden],.over[hidden]{display:none}figure{margin:0}figcaption{font-size:14px;color:#4b5563;padding-top:6px}
.large{display:block;width:100%;padding:0;border:1px solid #d1d5db;border-radius:8px;overflow:hidden;background:#e5e7eb}.large img{display:block;width:100%}
.tall .large{max-height:620px}.missing{margin:0;display:grid;place-items:center;min-height:200px;height:calc(100% - 30px);border:2px dashed #9ca3af;border-radius:8px;color:#4b5563}
.stack{position:relative;margin:12px auto;max-width:1440px;border:1px solid #d1d5db;overflow:hidden}.phone .stack{max-width:390px}.stack img{display:block;width:100%}
.stack .top{position:absolute;inset:0;clip-path:inset(0 0 0 var(--at,50%))}.stack i{position:absolute;top:0;bottom:0;left:var(--at,50%);border-left:2px solid #b91c1c}
.over{text-align:center}.over input{width:min(100%,1440px)}.phone .over input{width:390px}select{font:inherit;padding:6px}
.notes{display:grid;grid-template-columns:2fr 1fr;gap:24px;margin-top:16px;font-size:15px}.notes ul{margin:0;padding-inline-start:20px}.notes p{margin:0 0 8px}
dialog{border:0;padding:0;max-width:96vw;max-height:94vh;border-radius:8px}dialog img{display:block;max-width:none}dialog p{position:sticky;top:0;margin:0;padding:8px 16px;background:#0b1220;color:#fff;display:flex;gap:16px;align-items:center}
dialog button{margin-inline-start:auto;padding:6px 14px}dialog::backdrop{background:#000b}
:focus-visible{outline:3px solid #047857;outline-offset:2px}`;

const SCRIPT = `
const large=document.querySelector('dialog');
document.addEventListener('click',({target})=>{
  const of=target.closest('button');if(!of)return;
  if(of.matches('.large')){const from=of.querySelector('img');const img=large.querySelector('img');img.src=from.src;img.alt=from.alt;
    large.querySelector('span').textContent=from.alt;const isOther=of.closest('[data-of=acrobat]');img.style.width=isOther?from.naturalWidth/1.5+'px':of.closest('.phone')?'390px':'';large.showModal();large.scrollTop=0}
  if(of.dataset.view){const box=of.closest('section');const isOver=of.dataset.view==='over';
    box.querySelector('.row').hidden=isOver;box.querySelector('.over').hidden=!isOver;
    for(const one of box.querySelectorAll('[data-view]'))one.setAttribute('aria-pressed',String(one===of))}
  if(of.matches('dialog button'))large.close()});
large.addEventListener('click',(event)=>{if(event.target===large)large.close()});
document.addEventListener('input',({target})=>{const box=target.closest('.over');if(!box)return;
  if(target.matches('select'))box.querySelector('.top').src=target.value;
  else box.querySelector('.stack').style.setProperty('--at',target.value+'%')});`;

export function writePage(out: string): string {
  const file = path.join(out, 'notes.json');
  const empty = (): Note => ({ state: 'open', differs: [], acrobat: '' });
  const notes: Notes = existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as Notes)
    : { intro: [], screens: {} };
  for (const { id } of SCREENS) notes.screens[id] ??= empty();
  mkdirSync(out, { recursive: true });
  writeFileSync(file, `${JSON.stringify(notes, null, 2)}\n`);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The design and what was built</title><style>${STYLE}</style></head><body>
<header><h1>The design and what was built</h1>${notes.intro.map((one) => `<p>${escape(one)}</p>`).join('')}</header>
<nav aria-label="Screens">${SCREENS.map(({ id, title }) => `<a href="#${id}">${escape(title)}</a>`).join('')}</nav>
<main>${SCREENS.map((screen) => section(out, screen, notes.screens[screen.id] ?? empty())).join('\n')}</main>
<dialog><p><span></span><button type="button">Close</button></p><img src="data:," alt=""></dialog>
<script>${SCRIPT}</script></body></html>
`;
}
