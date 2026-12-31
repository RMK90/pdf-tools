/** The page on which the owner reads changed Arabic lines. It opens from the disk and asks for nothing. */
export interface ShownLine {
  readonly file: string;
  /** From 1. */
  readonly page: number;
  readonly from: string;
  readonly to: string;
  /** All words of the line, before and after. */
  readonly line: string;
  readonly changed: string;
}

export function linesPage(lines: readonly ShownLine[]): string {
  const shown = lines.map(({ file, page, from, to, line, changed }, nth) => ({
    ...{ id: String(nth + 1).padStart(2, '0'), file, page, from, to, line, changed },
  }));
  const data = JSON.stringify(shown).replaceAll('<', String.raw`\u003c`);
  return PAGE.replace('/*LINES*/', () => data).replaceAll('{count}', String(lines.length));
}

const PAGE = `<!doctype html>
<html lang="en">
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width" />
  <title>{count} changed Arabic lines to read</title>
  <style>
    body { font: 16px/1.5 system-ui, sans-serif; margin: 0; background: #f4f4f6; color: #1b1b22; }
    header { position: sticky; inset-block-start: 0; z-index: 9; background: #fff; border-block-end: 1px solid #bbb;
      padding: 12px 24px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    header p { margin: 0; flex: 1 1 520px; }
    button { font: inherit; padding: 6px 14px; border: 1px solid #777; border-radius: 6px; background: #fff; cursor: pointer; }
    button:focus-visible, textarea:focus-visible { outline: 3px solid #1d6fb8; }
    section { max-width: 1200px; margin: 20px auto; padding: 18px 20px; background: #fff; border: 1px solid #ccc;
      border-radius: 10px; scroll-margin-block-start: 130px; }
    h2 { margin: 0 0 10px; font-size: 17px; }
    figure { margin: 0 0 10px; }
    figcaption { font-weight: 600; font-size: 14px; }
    img { display: block; max-width: 100%; max-height: 260px; border: 1px solid #ccc; margin-inline-start: auto; }
    .words { font: 21px/1.9 'Segoe UI', Tahoma, sans-serif; margin: 0 0 6px; }
    .words mark { background: #ffe08a; padding: 0 4px; border-radius: 4px; }
    .words .new { background: #bfe3ff; }
    .answer { display: flex; flex-wrap: wrap; gap: 10px; align-items: start; }
    textarea { flex: 1 1 320px; font: 17px/1.5 'Segoe UI', Tahoma, sans-serif; min-height: 42px; box-sizing: border-box; }
    [aria-pressed='true'].right { background: #d8f3dc; border-color: #2d6a4f; font-weight: 600; }
    [aria-pressed='true'].wrong { background: #ffd9d6; border-color: #b3261e; font-weight: 600; }
  </style>
  <header>
    <p>
      <b>In each line one word was replaced by another.</b> The new word is only an example, so the sentence need not
      make sense. Look at the picture after: are the letters of the new word right and joined as they should be, and
      do they look like the words beside it? Is the space around it right? Then press "Right" or "Wrong".
    </p>
    <span id="count" aria-live="polite"></span>
    <button id="next">Next without an answer</button>
    <button id="save">Save as a file</button>
  </header>
  <main></main>
  <script>
    const lines = /*LINES*/;
    const KEY = 'lines-check';
    let state = {};
    try { state = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
    // An answer belongs to the words, so that another set of lines does not get it.
    const keyOf = (line) => [line.file, line.page, line.from, line.to].join('|');
    for (const line of lines) state[keyOf(line)] ??= { answer: '', remark: '' };
    const own = (line) => state[keyOf(line)];
    const make = (name, inside, more = {}) => Object.assign(document.createElement(name), { textContent: inside }, more);
    const keep = () => {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
      const done = lines.filter((line) => own(line).answer !== '');
      const wrong = done.filter((line) => own(line).answer === 'wrong').length;
      document.querySelector('#count').textContent = done.length + ' of ' + lines.length + ' answered, ' + wrong + ' wrong';
    };
    const words = (text, word, kind) => {
      const row = make('p', '', { className: 'words', dir: 'rtl', lang: 'ar' });
      let isMarked = false;
      for (const one of text.split(' ')) {
        const isIt = one === word && !isMarked;
        isMarked ||= isIt;
        row.append(isIt ? make('mark', one, { className: kind }) : one, ' ');
      }
      return row;
    };
    for (const line of lines) {
      const section = make('section', '', { id: 'line-' + line.id });
      section.append(make('h2', line.id + '. ' + line.file + ', page ' + line.page));
      for (const [kind, text, word] of [['before', line.line, line.from], ['after', line.changed, line.to]]) {
        const figure = make('figure', '');
        const picture = make('img', '', { src: 'lines-pictures/' + line.id + '-' + kind + '.png', alt: 'The line ' + kind });
        figure.append(make('figcaption', kind === 'before' ? 'Before' : 'After'), picture, words(text, word, kind === 'after' ? 'new' : 'old'));
        section.append(figure);
      }
      const answer = make('div', '', { className: 'answer' });
      const buttons = ['right', 'wrong'].map((kind) => make('button', kind === 'right' ? 'Right' : 'Wrong', { className: kind }));
      const show = () => { for (const button of buttons) button.setAttribute('aria-pressed', String(own(line).answer === button.className)); keep(); };
      for (const button of buttons)
        button.onclick = () => { own(line).answer = own(line).answer === button.className ? '' : button.className; show(); };
      const remark = make('textarea', '', { dir: 'auto', placeholder: 'Remark, if any', value: own(line).remark });
      remark.setAttribute('aria-label', 'Remark on line ' + line.id);
      remark.oninput = () => { own(line).remark = remark.value; keep(); };
      answer.append(...buttons, remark);
      section.append(answer);
      document.querySelector('main').append(section);
      show();
    }
    document.querySelector('#next').onclick = () => {
      const open = lines.find((line) => own(line).answer === '');
      if (open) document.querySelector('#line-' + open.id).scrollIntoView();
    };
    document.querySelector('#save').onclick = () => {
      const result = lines.map(({ id, file, page, from, to }) => ({ line: id, file, page, from, to, ...own({ file, page, from, to }) }));
      const link = make('a', '', { download: 'lines-check.json' });
      link.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 1)], { type: 'application/json' }));
      link.click();
    };
  </script>
</html>
`;
