import type { HomeWords } from './types.ts';

export const home: HomeWords = {
  groups: {
    sign: 'Edit and sign',
    convert: 'Convert',
    organise: 'Organise pages',
    protect: 'Privacy',
    edit: 'Numbers and marks',
    optimise: 'Compress',
    images: 'Images',
    files: 'Files',
  },
  intro:
    'Edit, convert, sign and protect PDFs for free. No account, and your documents are never shared with third parties.',
  ticks: {
    device: 'Files stay on your device',
    tested: 'Tested to send nothing',
    source: 'Open source',
  },
  card: {
    title: 'Open a file',
    text: 'A PDF opens in the editor. For a scan, an image or a ZIP, you pick what to do.',
    uploads: 'Nothing is uploaded.',
    all: 'See all tools',
  },
  open: {
    drop: 'Drop it anywhere',
    question: 'What do you want to do?',
    another: 'Choose another file',
    scan: 'Scanned PDF',
    image: 'Image',
    archive: 'ZIP file',
    files: { one: '{count} file', other: '{count} files' },
    unknown: 'No other tool here opens this kind of file.',
    mixed: 'No other tool here takes these files together.',
    empty: 'This file is empty.',
    folder: "That's a folder. Choose the files in it instead.",
    damaged: 'This file is damaged. You may be able to recover some of its pages.',
    tooLarge: 'This is too large to open here. The limit is {limit}.',
    notLoaded: "The file couldn't be opened. Check your connection and try again.",
    again: "For {tools}, you'll choose the file again once the language has loaded.",
  },
  measured: {
    title: 'Measured on public files',
    how: 'How we test',
    word: { figure: 'Keeps the layout', on: 'checked on 55 public files' },
    arabic: {
      figure: '62% → 91%',
      on: 'of words copied right in Chrome, on a page each of nine Arabic PDFs',
    },
    hidden: { figure: '14 of 56', on: 'public PDFs had hidden text' },
    ocr: { figure: '7 languages', on: 'Arabic and six more' },
  },
  star: 'Star a tool to keep it at the top.',
  source: { title: 'Open source', text: 'Anyone can read the code.' },
  languages: { title: 'Seven languages', text: 'Most tools in all seven.' },
  search: {
    pdfTo: 'Compress a PDF to {size}',
    imageTo: 'Resize an image to {size}',
    none: 'No tool found',
    noneText: 'Try another word, like “merge” or “sign”.',
    found: {
      one: '{count} result. Arrow keys choose, Enter opens.',
      other: '{count} results. Arrow keys choose, Enter opens.',
    },
  },
};
