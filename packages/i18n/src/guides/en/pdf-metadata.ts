import type { GuideText } from '../types.ts';

/** Every figure is from docs/tools/inspect.md, "Real files", and a test compares the table. */
export const pdfMetadata: GuideText = {
  title: 'What metadata does a PDF have? 56 public files checked',
  description:
    'We looked inside 56 public PDFs for metadata, earlier versions, hidden text and scripts. See what we found, what each thing is, and how to remove it.',
  h1: "What a PDF holds that its pages don't show",
  intro: "We looked inside 56 public PDFs. Each one held something that its pages don't show.",
  table: {
    caption: 'Forms, laws, reports and papers from public bodies, 4,294 pages in all.',
    head: ['What was in the file', 'Files of 56'],
    rows: [
      ['Properties', '56'],
      ['Web links', '33'],
      ['Earlier versions', '17'],
      ['Hidden text', '14'],
      ['Data left by programs', '12'],
      ['Scripts', '11'],
      ['Text under a box or image', '6'],
      ['Attachments', '6'],
      ['Very small text', '5'],
      ['Searchable text of scanned pages', '4'],
      ['Thumbnails', '4'],
      ['Hidden layers', '2'],
      ['Very pale text', '2'],
      ['Starting other programs', '1'],
    ],
  },
  sections: [
    {
      id: 'metadata',
      heading: 'Do PDFs have metadata, and what is stored?',
      body: [
        'Yes. All 56 files had properties, and nearly every one said who made it and with which program. Properties can hold a title, an author, a subject, keywords, and the times when the file was made and last changed.',
        "The same details can stand in two places: a short list, and a longer record called XMP. Programs also leave notes there for one another. In one file, such a note named a folder on somebody's computer.",
      ],
      next: { text: 'To read or change these details: {page}', tool: 'metadata' },
    },
    {
      id: 'kinds',
      heading: 'What are the other things in the table?',
      body: [
        [
          [
            'Web links',
            'addresses that open when you click. The words on the page can say something else.',
          ],
          ['Hidden text', 'white, outside the edge of the page, or cut off by a frame.'],
          [
            'Data left by programs',
            'notes that one program keeps for itself, for the next time it opens the file.',
          ],
          ['Attachments', 'whole files inside the PDF, of any kind.'],
          ['Very small text', 'under 2.5 points, too small to read.'],
          [
            'Searchable text of scanned pages',
            'invisible words over the image of a page, so that you can search a scan.',
          ],
          ['Thumbnails', 'small images of the pages.'],
          ['Hidden layers', 'parts of a drawing that are switched off.'],
          ['Very pale text', 'almost the same colour as what lies behind it.'],
        ],
        'We looked for comments too, and none of the 56 files had any.',
      ],
    },
    {
      id: 'history',
      heading: 'Does a PDF have an edit history?',
      body: [
        'Not a list of changes. But 17 of the 56 files held at least one earlier version. Some programs save a change by adding it to the end of the file. What was there before stays inside, and the right program can bring it back.',
        "We count earlier versions. We don't show what they said.",
      ],
    },
    {
      id: 'scripts',
      heading: 'Can a PDF contain a virus?',
      body: [
        'A PDF can hold scripts, and it can ask to start another program. 11 of the 56 files had scripts, and all 11 were forms, where scripts add up numbers or check what you type. One file had an action that starts another program.',
        "We don't judge whether a script does harm, so this was not a virus check. Our tool isn't one either. It shows you that a script is there.",
      ],
    },
    {
      id: 'hidden-text',
      heading: 'Why do files have hidden text?',
      body: [
        '16 files had hidden text, text under a box or image, or both. We looked at places in each of them. What we saw was left over from making the document:',
        [
          'lines for the print shop, white or beyond the edge of the page',
          'old labels under a newer chart or legend',
          'words cut off by the frame around them',
          'a white placeholder that nobody filled in',
        ],
      ],
    },
    {
      id: 'black-box',
      heading: 'Are the words under a black box still there?',
      body: [
        'They can be. A box drawn over a word covers it on the screen, but the word stays in the file. Anyone can select and copy it. In 6 of the 56 files, words were still there under a box or an image.',
      ],
      next: { text: 'To black out words so that they are really gone: {page}', tool: 'redact' },
    },
    {
      id: 'remove',
      heading: 'How do you find and remove hidden data?',
      body: [
        'Choose your file in the tool below. It reads the file on your device and lists what it finds, with the page for hidden words. Untick what you want to keep, then click “Save a clean copy”.',
        '54 of the 56 files got a copy with the settings that the tool starts with. The other two are Arabic reports in which a hidden line lies on a visible one. There you get no file, but the reason, and a button that keeps this kind of text and removes the rest. Both reports needed it twice before they gave a copy.',
      ],
      next: { text: 'Look inside your own file: {page}', tool: 'inspect' },
    },
    {
      id: 'method',
      heading: 'How did we look, and what can we not find?',
      body: [
        'We ran that tool over every page of the 56 files, 9 of them in Arabic. The table counts files, not places. It shows what public files hold, not how common each thing is in all PDFs. What counts as very small or very pale is our own choice.',
        "We can't find:",
        [
          'words or data inside images, and images under a box',
          'what is inside an attached file',
          'words that are only partly covered',
          'text that lies exactly under the same text',
          'what an earlier version said',
        ],
      ],
    },
  ],
  fromTool: 'What we found in 56 public files: {page}',
};
