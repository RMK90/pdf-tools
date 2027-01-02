import type { GuideText } from '../types.ts';

/**
 * Every figure is from docs/tools/inspect.md, docs/tools/pdf-to-word.md, docs/studies/arabic-text.md and
 * docs/tools/recognition.md. A test compares them.
 */
export const howWeTest: GuideText = {
  title: 'How we test our PDF tools, and what the results show',
  description:
    "We run our PDF tools on 56 public documents and count what comes out. See the files, the figures, and what they don't show.",
  h1: 'How we test our PDF tools',
  intro:
    'We run the tools on 56 public PDFs with 4,294 pages and count what comes out. These are the results, and their limits.',
  table: {
    caption: 'What we counted in 56 public PDFs',
    head: ['Result', 'Files of 56'],
    rows: [
      ['Became a Word file', '55'],
      ['Had more pages in Word than in the PDF', '0'],
      ['Had hidden text', '14'],
      ['Had text under a box or an image', '6'],
      ['Gave a copy without the hidden data, using the default options', '54'],
    ],
  },
  sections: [
    {
      id: 'files',
      heading: 'Which files do we use?',
      body: [
        'Forms, instructions, laws, reports and scientific papers that public bodies have put online. Nine of the 56 are in Arabic, some are scans, and the longest have hundreds of pages. Nobody made them for a test, so they hold the odd things that real files hold.',
        "We chose them for variety. They aren't a fair sample of all PDFs, and there are no private letters, invoices or contracts among them. We also make our own small files for faults that we want to see one at a time. Where a figure comes from those, we say so.",
      ],
    },
    {
      id: 'word',
      heading: 'How do we test PDF to Word?',
      body: [
        "We convert every file, open the result in Microsoft Word, and compare Word's pages with those of the PDF. 55 of the 56 files became a Word file. The other one holds only scans and needs text recognition first. Word opened all 55 without an error message.",
        'None of the 55 has more pages in Word than it had as a PDF. That matters because one line too many pushes everything after it onto the next page.',
        "It doesn't mean that every page looks the same. In some dense charts, labels lie over each other. Formulas can come out in the wrong order. Table headings that are printed sideways can be left out, and the tool tells you when that happens.",
      ],
      next: { text: 'See how it does with your own file: {page}', tool: 'pdf-to-word' },
    },
    {
      id: 'arabic',
      heading: 'How do we test Arabic text?',
      body: [
        'We took one page from each of nine public Arabic PDFs, wrote down a paragraph, and had a person check it against the page. Then we copied the same paragraph and counted the words that came out right, before and after our repair:',
        [
          ['Chrome', 'from 62% to 91%'],
          ['Firefox', 'from 59% to 76%'],
          ['Our tool PDF to text', 'from 80% to 95%'],
        ],
        "A word counts as right wherever it stands in the copied text, so words in the wrong order don't show in these figures. In the Word files we counted the same nine paragraphs again, and 501 of their 521 words were right.",
      ],
    },
    {
      id: 'hidden',
      heading: 'How do we test the search for hidden data?',
      body: [
        "We looked at every kind of thing that a PDF can hold without showing it. In 14 of the 56 files there was hidden text, such as old labels under a chart or print-shop notes beyond the edge of the page. We looked at places in each file to see that it really was text the page doesn't show.",
        'With the default options, 54 files gave a cleaned copy. We opened each copy again with a second program that shares nothing with the first, and it found none of what was removed. The other two gave no copy, because something visible would have changed. The tool then says why.',
      ],
    },
    {
      id: 'ocr',
      heading: 'How do we test text recognition?',
      body: [
        'Here we need to know every word in advance, so we make the pages ourselves: clean ones, poor scans and photos. On our Arabic pages, this share of the words was missing:',
        [
          ['Clean pages', '2.4%'],
          ['Poor scans', '4.4%'],
          ['Photos', '6.8%'],
        ],
        "Pages from other sources are harder. Handwriting isn't read, and numbers in Arabic digits are often read wrong. The tool reads seven languages, but we haven't measured them all in the same way, so we give no figure for each.",
      ],
      next: { text: 'Try it on a scan of yours: {page}', tool: 'ocr' },
    },
    {
      id: 'sending',
      heading: 'How do we know that nothing is sent?',
      body: [
        'For every tool there is a test that loads the page, cuts the network connection, and then does the whole job up to the download. It also records every request that the page tries to make. A single one, and the test fails.',
        'These tests run in the engines behind Chrome, Firefox and Safari before we publish a change. You can do the same yourself: open a tool, wait until it has loaded, switch off your connection, and use it.',
      ],
    },
    {
      id: 'limits',
      heading: "What don't these figures show?",
      body: [
        [
          'How often a fault occurs in general. 56 files show what can happen, not how common it is.',
          'How your own file will turn out. Look at the result before you pass it on.',
          "How other tools would do. We haven't measured any here.",
          'That every page is right. Programs count most of it, and only some of the pages were looked at as well.',
        ],
        'When a tool changes, we count again. If a figure gets worse, it stands here as it is.',
      ],
    },
  ],
  fromTool: 'What we measured, and on which files: {page}',
};
