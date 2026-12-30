import type { LocalContent } from '../types.ts';

export const unzip: LocalContent = {
  page: {
    title: 'Unzip files online free - open a ZIP, no upload',
    description:
      "Unzip files online and see what's inside first. Extract one file or all of them, also from a ZIP with a password. Free, and nothing is uploaded.",
    h1: 'Unzip files online',
    intro:
      'Open a ZIP and extract one file or all of them. You see every name and size before anything is extracted.',
    howTo: [
      'Choose a ZIP and look through the list.',
      "Untick what you don't need, and type the password if it has one.",
      'Click Extract files and save them.',
    ],
    faq: [
      {
        question: "What can't it open?",
        answer:
          "RAR, 7z and TAR files, ZIPs in several parts, and a few rare compression methods. It can't open a locked ZIP without the password either, and it never guesses one.",
      },
      {
        question: 'Does it check the files for viruses?',
        answer:
          "No. You see the full name and size of each file, and which ones can start a program. What's inside the files isn't checked.",
      },
      {
        question: 'Why does a name have a warning?',
        answer:
          'Some names are misleading: hidden characters turn their letters around, or they point to another folder. You see those characters, and the file is saved under its plain name.',
      },
      {
        question: 'Can I open a ZIP on my phone?',
        answer:
          'Yes, in the browser. Your phone saves each file as a download. Some browsers first ask you to allow several downloads.',
        next: { text: 'To create a ZIP yourself: {page}', tool: 'zip' },
      },
      {
        question: 'Is my ZIP uploaded?',
        answer: "No. It's opened on your device, and the password never leaves it.",
      },
    ],
    goodToKnow: [
      "Folders aren't kept. Every file is saved separately, and duplicate names get a number.",
      'Older ZIP passwords (ZipCrypto) are opened too, not only AES.',
      'If a locked ZIP holds nothing but another ZIP, that one is opened too.',
      'If Arabic or accented names look wrong, choose another encoding.',
      'At most 1 GB is extracted at once, and only the first 1,000 files are listed.',
    ],
  },
  name: 'Unzip',
  summary: 'Open a ZIP and extract its files.',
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
    start: 'Extract files',
    working: 'Extracting files…',
    done: 'Your files are ready',
    options: {},
    says: {
      holds: {
        one: '{count} file, {size} when extracted',
        other: '{count} files, {size} when extracted',
      },
      more: 'This ZIP has {count} files. Only the first {shown} can be extracted here.',
      password: 'ZIP password',
      nameLetters: 'Encoding of the file names',
      'letters-utf-8': 'Unicode',
      'letters-cp437': 'Western (DOS)',
      'letters-cp720': 'Arabic (DOS)',
      'letters-windows-1256': 'Arabic (Windows)',
      all: 'All files',
      list: 'Files in the ZIP',
      otherName: 'The ZIP also has another name for this file:',
      hiddenSigns: "This name has hidden characters. It's saved as:",
      elsewhere: "This name points to another folder. It's saved as:",
      isZip: 'This is another ZIP. Save it, then open it here.',
      isZipOpened: 'This is another ZIP. Its files are extracted too.',
      'inside-opened': 'This ZIP held only another ZIP, which was opened too.',
      'inside-locked': 'The ZIP inside has a password of its own. Save it, then open it here.',
      'inside-damaged':
        "The ZIP inside couldn't be opened because it's damaged. You can still save it.",
      'inside-nothing':
        'No file could be extracted from the ZIP inside. You can still save that ZIP.',
      runs: 'Opening this file can start a program.',
      noPassword: 'Type the ZIP password first.',
      noFiles: 'Select at least one file.',
      wrongPassword: 'Wrong password. Try again.',
      notAZip: "This isn't a ZIP, or it's damaged.",
      nothingTitle: 'No file could be extracted',
      notTaken: {
        one: "{count} file couldn't be extracted",
        other: "{count} files couldn't be extracted",
      },
      saveAll: { one: 'Save the file', other: 'Save all {count} files' },
      mayAsk: 'Your browser may ask you to allow several downloads.',
      'problem-damaged': "It's damaged.",
      'problem-unsupported': "It uses a compression method that isn't supported.",
      'problem-overlaps': 'It shares its data with another file, which a valid ZIP never does.',
      'problem-larger': "It's larger than the ZIP says, so it was stopped.",
      'problem-limit': 'With this file, more than 1 GB would be extracted.',
      'problem-password': "The password doesn't open this file.",
      'problem-not-a-zip': "This isn't a ZIP.",
    },
  },
  variants: {},
};
