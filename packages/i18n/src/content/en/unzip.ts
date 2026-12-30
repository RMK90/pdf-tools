import type { LocalContent } from '../types.ts';

export const unzip: LocalContent = {
  page: {
    title: 'Unzip files online free - open a ZIP, no upload',
    description:
      "Unzip files online and see what's in them first. Take out one file or all of them, also from a ZIP with a password. Free, and nothing is uploaded.",
    h1: 'Unzip files online',
    intro:
      'Open a ZIP and see the names and sizes of its files before anything comes out. Then take out one file or all of them. Nothing in it is opened or started.',
    howTo: [
      'Choose a ZIP file and read the list.',
      "Untick what you don't need, and type the password if it has one.",
      'Click Take out files and save them.',
    ],
    faq: [
      {
        question: "What can't it open?",
        answer:
          'RAR, 7z and TAR files, ZIPs in several parts, and a few rare kinds of compression. Without the password, a locked ZIP stays closed: no password is ever guessed.',
      },
      {
        question: 'Does it say whether a file could do harm?',
        answer:
          "No, this is no virus check. You see the full name and size of each file, and which ones can start a program. Nobody has looked at what's inside them.",
      },
      {
        question: 'Why is a name marked?',
        answer:
          'Names can mislead: with signs that turn letters around, or with a path that leads out of the folder. You see such signs, and the file is saved by its plain name.',
      },
      {
        question: 'Can I open a ZIP on my phone?',
        answer:
          'Yes, in the browser. Your phone saves each file as a download. Some browsers ask first whether several downloads are allowed.',
        next: { text: 'To make a ZIP yourself: {page}', tool: 'zip' },
      },
      {
        question: 'Is my ZIP uploaded?',
        answer: "No. It's read on your device, and the password never leaves it.",
      },
    ],
    goodToKnow: [
      'Folders are left out. Every file is saved by its own name, and equal names get a number.',
      "A file that gets larger than the ZIP says is stopped, and you don't get it.",
      'At most 1 GB comes out at once. The first 1,000 files are listed.',
      'If Arabic or accented names look wrong, pick other letters for them.',
      'Both kinds of passwords work: AES and the old ZipCrypto.',
    ],
  },
  name: 'Unzip',
  summary: 'See what is in a ZIP and take out what you need.',
  keywords: [
    'unzip',
    'unzip files online',
    'open zip file',
    'extract zip',
    'zip opener',
    'unpack',
    'archive',
  ],
  labels: {
    start: 'Take out files',
    working: 'Taking out files…',
    done: 'Your files are ready',
    options: {},
    says: {
      holds: {
        one: '{count} file, {size} once taken out',
        other: '{count} files, {size} once taken out',
      },
      more: 'It holds {count} files. Only the first {shown} are listed and can be taken out here.',
      password: 'Password of this ZIP',
      nameLetters: 'Letters in the names',
      'letters-utf-8': 'Unicode',
      'letters-cp437': 'Western (DOS)',
      'letters-cp720': 'Arabic (DOS)',
      'letters-windows-1256': 'Arabic (Windows)',
      all: 'All files',
      list: 'Files in the ZIP',
      otherName: 'Another name stands before the file itself:',
      hiddenSigns: "This name has signs that can't be seen. It is saved as:",
      elsewhere: 'This name leads to another folder. It is saved as:',
      isZip: 'This is another ZIP. Save it, then open it here as well.',
      runs: 'Opening this file can start a program.',
      noPassword: 'Type the password of this ZIP first.',
      noFiles: 'Tick at least one file first.',
      wrongPassword: "The password doesn't fit. Type it again.",
      notAZip: "This isn't a ZIP, or it's damaged.",
      nothingTitle: 'No file could be taken out',
      notTaken: { one: '{count} file did not come out', other: '{count} files did not come out' },
      saveAll: { one: 'Save the file', other: 'Save all {count} files' },
      mayAsk: 'Your browser may ask whether several downloads are allowed.',
      'problem-damaged': 'It is damaged.',
      'problem-unsupported': "It is packed in a way that isn't supported here.",
      'problem-overlaps': 'It shares its bytes with another file, which no honest ZIP does.',
      'problem-larger': 'More came out than the ZIP says, so it was stopped.',
      'problem-limit': 'More than 1 GB would have come out in all.',
      'problem-password': "The password doesn't fit this file.",
      'problem-not-a-zip': "This isn't a ZIP.",
    },
  },
  variants: {},
};
