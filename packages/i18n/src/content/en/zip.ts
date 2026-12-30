import type { LocalContent } from '../types.ts';

export const zip: LocalContent = {
  page: {
    title: 'PDF to ZIP free - zip files online, with a password',
    description:
      'Change a PDF to ZIP, or put any files into one. Add a password, or make the ZIP fit in one email. Free, no sign-up, and nothing is uploaded.',
    h1: 'PDF to ZIP',
    intro:
      'Zip files online: PDFs, photos, documents or anything else become one ZIP. Give it a password, or have it made small enough for an email.',
    howTo: [
      'Add your files, of any kind.',
      'Pick a password if you need one.',
      'Click Create ZIP and download it.',
    ],
    faq: [
      {
        question: "What can't it do?",
        answer:
          "A ZIP alone hardly makes PDFs or photos smaller, as they're compressed already. It also can't hide file names: anyone can read those, even in a ZIP with a password.",
      },
      {
        question: 'Which password should I pick?',
        answer:
          "Strong (AES-256) for anything private. Windows doesn't open it by itself, so the other person needs a program such as 7-Zip. Weak opens in Windows 10, but it can be cracked.",
      },
      {
        question: 'How do I create a ZIP file to send via email?',
        answer:
          "Under “More options”, pick the limit of your mail. PDFs and photos lose image quality until the ZIP fits. Other files stay as they are. If it can't fit, you're told.",
      },
      {
        question: 'Are my files uploaded?',
        answer: 'No. The ZIP is made on your device, and the password never leaves it.',
      },
    ],
    goodToKnow: [
      'Mail can make attachments 37% larger on the way. So for an email of 25 MB, the ZIP gets at most 18.2 MB.',
      'On a phone, a ZIP with a strong password needs an app. On a Mac, it may need a program such as Keka.',
      "Hidden data can be removed from PDFs, JPG, PNG and WebP. Word files, videos and others aren't looked at.",
      'Files with the same name get a number, like report (2).pdf.',
      "Up to 1,000 files and 500 MB at once. Folders can't be added, only the files in them.",
    ],
  },
  name: 'Create ZIP',
  summary: 'Put files of any kind into one ZIP, small enough for an email.',
  keywords: [
    'zip files online',
    'create zip file to send via email',
    'compress files',
    'email attachment',
    'archive',
    'aes',
    '7-zip',
  ],
  labels: {
    start: 'Create ZIP',
    working: 'Zipping and checking…',
    done: 'Your ZIP is ready',
    options: {
      password: {
        label: 'Password',
        choices: { none: 'No password', strong: 'Strong password', weak: 'Weak password' },
        hints: {
          none: 'Anyone can open it.',
          strong: "AES-256. Windows doesn't open it by itself: it takes a program such as 7-Zip.",
          weak: "Opens in Windows 10 by itself, and Windows 11 may refuse it. It can be cracked, so it's not for private files.",
        },
      },
      email: {
        label: 'Fit in one email',
        choices: {
          off: 'Any size',
          mb10: '10 MB',
          mb20: '20 MB',
          mb25: '25 MB',
          other: 'Another size',
        },
      },
      megabytes: { label: 'Size of the email in MB' },
      clean: { label: 'First remove hidden data from PDFs and camera data from photos' },
    },
    says: {
      folder: "This is a folder, or it can't be read. Add the files themselves.",
      letters: 'Use only English letters, digits and signs, at most 99.',
      leftTitle: 'Some files still have their hidden data',
      leftWhy: "Nothing is packed yet. Hidden data couldn't be removed from these files:",
      'why-locked': 'It needs a password to open.',
      'why-signed': 'It has a digital signature, which a changed copy would lose.',
      'why-kind': "This kind of image can't be done here.",
      'why-refused': 'No copy without hidden data could be made.',
      leaveOut: { one: 'Leave this file out', other: 'Leave these files out' },
      asTheyAre: { one: 'Pack it as it is', other: 'Pack them as they are' },
      packed: { one: '{count} file, {size} in all', other: '{count} files, {size} in all' },
      'opens-none': 'Windows, macOS, iPhone and Android open it without another program.',
      'opens-strong':
        'With a strong password. Windows needs a program such as 7-Zip to open it, and a phone needs an app.',
      'opens-weak':
        "With a weak password. Windows 10 and macOS open it by themselves. It can be cracked, so don't rely on it.",
      fits: 'It fits in an email of {limit}.',
      tooLarge:
        "It doesn't fit in an email of {limit}. For that it can have {room}, and it has {size}. Send fewer files at once.",
      smaller: { one: '{count} file was made smaller', other: '{count} files were made smaller' },
      change: '{before} to {after}, {saving} smaller',
      nothingSmaller: 'No file had to be made smaller.',
      nothingToShrink: 'None of the files could be made smaller.',
      cleaned: {
        one: '{count} PDF or image was checked, and hidden data found in it was removed.',
        other: '{count} PDFs and images were checked, and hidden data found in them was removed.',
      },
      others: {
        one: "{count} other file wasn't looked at. It can still hold hidden data.",
        other: "{count} other files weren't looked at. They can still hold hidden data.",
      },
      packedAsTheyWere: 'Packed with their hidden data',
      wereLeftOut: 'Left out',
    },
  },
  variants: {},
};
