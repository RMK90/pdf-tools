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
          "A ZIP alone hardly makes PDFs or photos smaller, as they're compressed already. And a password alone doesn't hide file names. For that, tick “Hide the names too”.",
      },
      {
        question: 'Which password should I pick?',
        answer:
          "Strong (AES-256) for anything private. Windows doesn't open it by itself, so the other person needs a program such as 7-Zip. Weak opens in Windows 10, but it can be cracked.",
      },
      {
        question: 'How do I create a ZIP file to send via email?',
        answer:
          "Under “More options”, pick the limit of your mail. PDFs and photos lose image quality until the ZIP fits. If it can't fit, no file is changed, and you can get several ZIPs.",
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
      hideNames: { label: 'Hide the names too' },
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
      thinScans: {
        label: 'Let scans go below 120 pixels per inch, which can make small print hard to read',
      },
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
      noneSmaller: 'No file was made smaller.',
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
      twoSteps:
        'The names are hidden. It opens in two steps: take out the ZIP inside with the password, then open that one.',
      sizeTitle: "It doesn't fit in one email",
      sizeWhy:
        'Nothing is packed yet, and no file was made smaller. For an email of {limit}, a ZIP can have {room}. With every file at its smallest it would have {least}.',
      tooLargeAlone: {
        one: "This file is too large for an email by itself, even at its smallest. More ZIPs don't help it, so it stays out of them:",
        other:
          "These files are too large for an email by themselves, even at their smallest. More ZIPs don't help them, so they stay out:",
      },
      mustShrink: {
        one: 'For ZIPs that fit, this file has to be made smaller:',
        other: 'For ZIPs that fit, these files have to be made smaller:',
      },
      scansKept:
        'Scans keep at least 120 pixels per inch. You can change that under “More options”.',
      sendSeveral: {
        one: 'Make {count} ZIP for email',
        other: 'Make {count} ZIPs, one for each email',
      },
      sendOne: { one: 'Pack it as it is, {size}', other: 'Pack all in one ZIP, {size}' },
      severalDone: { one: 'Your ZIP is ready', other: 'Your {count} ZIPs are ready' },
      eachFits: {
        one: 'It fits in an email of {limit}.',
        other: 'Each ZIP fits in an email of {limit}. Send one with each.',
      },
      stayedOut: {
        one: "Not in a ZIP, as it's too large for an email",
        other: "Not in a ZIP, as they're too large for an email",
      },
      changeScans:
        '{before} to {after}, {saving} smaller. Its scans now have {dpi} pixels per inch.',
      saveAll: { one: 'Save the ZIP', other: 'Save all {count} ZIPs' },
      mayAsk: 'Your browser may ask whether several downloads are allowed.',
      oneOf: 'files {number} of {total}.zip',
    },
  },
  variants: {},
};
