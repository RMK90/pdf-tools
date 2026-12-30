import type { GuideText } from '../types.ts';

/**
 * Every figure is from docs/studies/arabic-text.md, and those of the printed page from
 * docs/studies/arabic-printed.md. A test compares them all.
 */
export const arabicText: GuideText = {
  title: 'Why Arabic text copied from a PDF is backwards or gibberish',
  description:
    "We copied Arabic from nine public PDFs and counted the words that came out right. See five causes, what a repair changes, and what it can't.",
  h1: 'Why Arabic copied from a PDF comes out wrong',
  intro:
    'We copied a paragraph from each of nine public Arabic PDFs. In Chrome, 62% of the words came out right on average.',
  table: {
    caption: 'What was wrong. One file can have several faults.',
    head: ['Cause', 'Files of 9'],
    rows: [
      ['The two letters of لا and similar pairs change places', '7'],
      ['Wrong or missing letters in a font', '4'],
      ['Words, brackets or numbers in the wrong order (at least)', '4'],
      ["A font that doesn't name its letters at all", '1'],
      ['Gaps inside words', '1'],
    ],
  },
  sections: [
    {
      id: 'backwards',
      heading: 'Why is Arabic text backwards after copying?',
      body: [
        'In our files it was usually two letters, not the whole word. Many fonts draw the two letters of لا as one shape. Chrome turns that pair round when you copy, so “للاختبار” becomes “لالختبار”. This happened in 7 of the 9 files. Firefox does it too.',
        'Whole words can turn round as well. When a browser prints a page to PDF, it adds labels for copying to some fonts, and Chrome then reads the word from the wrong end: “تقرير” becomes “ريرقت”. We printed a test page of 148 words that way, and 53 came out right. None of the nine files was made like this.',
      ],
    },
    {
      id: 'gibberish',
      heading: 'Why does it turn into gibberish or symbols?',
      body: [
        'A PDF draws shapes, and a table in each font says which letters they are. Copying reads that table, not the page. So the page can look right while the copy is wrong.',
        'In one of the 9 files the table was missing, and not a single word came out right. In 4 files, letters in the table were wrong or missing, which turns “أعلى” into “أعى”. On one page, the letter ي was stored 624 times for a line that only stretches a word.',
      ],
    },
    {
      id: 'gaps',
      heading: 'Why are there gaps inside the words?',
      body: [
        'A PDF can place every letter by itself. The program that copies then has to guess from the gaps where a word ends. In one of the 9 files that went wrong, and 40% of the words came out right in Chrome. After repair it was 64%, partly because a faulty entry in the font had caused some of the gaps. The rest come from the page itself.',
      ],
    },
    {
      id: 'numbers',
      heading: 'Do numbers come out right?',
      body: [
        'Not always. The digits of a number kept their order. What changed places was what stands around them, such as two numbers with a dash between them. The nine paragraphs hold 27 numbers and signs. This many came out right, before and after repair:',
        [
          ['Chrome', 'from 15 to 16'],
          ['Firefox', 'from 24 to 25'],
          ['Our tool PDF to text', 'from 21 to 23'],
        ],
        'Many of the 27 stand in one paragraph, so this shows what can happen, not how often.',
      ],
    },
    {
      id: 'search',
      heading: "Why can't search find a word that I can see?",
      body: [
        "Search looks through the same text that copying gives you. If the word is broken there, search doesn't find it. If you can't select any words at all, the page is probably an image, as in a scan.",
      ],
    },
    {
      id: 'repair',
      heading: 'How much does repairing the PDF change?',
      body: [
        'Our repair writes the tables of the fonts again, using only what the fonts themselves say. Then we copied the same nine paragraphs again. Words that came out right, on average:',
        [
          ['Chrome', 'from 62% to 91%'],
          ['Firefox', 'from 59% to 76%'],
          ['Our tool PDF to text', 'from 80% to 95%'],
        ],
        'No file got worse, and the pages we compared looked the same to the pixel. On the page that we printed from a browser, all 148 words came out right in Chrome.',
      ],
      next: { text: 'To try it on your own file: {page}', tool: 'repair-arabic' },
    },
    {
      id: 'limits',
      heading: "What can't be repaired?",
      body: [
        [
          "Letters whose font doesn't say what they are. One file has 142 of them, and nothing in it could be repaired.",
          'Gaps and a wrong order that come from where the letters stand on the page. This is also why Firefox gains less.',
          "Swapped pairs of letters that can't be stored as one character.",
          'Scanned pages, because they are images.',
        ],
        'So a repaired file can still copy wrong in places. Compare names and numbers with the page.',
      ],
      next: { text: 'If you only need the words, not the PDF: {page}', tool: 'pdf-to-text' },
    },
    {
      id: 'method',
      heading: "How did we count, and what don't we know?",
      body: [
        "We took one page from each file and wrote down a paragraph of 44 to 88 words. A person checked all nine against the pages. A word counts as right if it's anywhere in the copied text, so a wrong order of whole words doesn't show in the percentages. Vowel marks aren't counted.",
        "For Chrome we asked its PDF viewer for the text. For Firefox we used its PDF reader on its own, not the browser. We didn't measure Acrobat, Safari or phones. Nine files show what goes wrong, not how common it is.",
      ],
    },
  ],
  fromTool: 'What we counted in nine public Arabic files: {page}',
};
