import type { LocalContent } from '../types.ts';

export const zip: LocalContent = {
  page: {
    title: 'PDF to ZIP free - zip files online, with a password',
    description:
      'Convert PDFs to a ZIP, or zip any other files. Add a password, or make the ZIP fit in one email. Free, no sign-up, and nothing is uploaded.',
    h1: 'PDF to ZIP',
    intro:
      'Put PDFs, photos and any other files into one ZIP. Add a password, or have the files made small enough for one email.',
    howTo: [
      'Add your files, of any kind.',
      'Choose a password if you need one.',
      'Click Create ZIP and download it.',
    ],
    faq: [
      {
        question: "What can't it do?",
        answer:
          "Zipping hardly shrinks PDFs and photos, because they're already compressed. And a password doesn't hide the file names, unless you tick “Hide file names too”.",
      },
      {
        question: 'Which programs open a ZIP with a password?',
        answer:
          "On Windows, a program such as 7-Zip: Windows itself can't open it. On a phone, an app. A Mac may need a program such as Keka. The Unzip tool on this site opens it too.",
      },
      {
        question: 'How do I create a ZIP file to send via email?',
        answer:
          "Under “More options”, choose the size limit of your email. PDFs and photos lose image quality until the ZIP fits. If it can't fit, no file is changed, and you can create several ZIPs.",
      },
      {
        question: 'Are my files uploaded?',
        answer: 'No. The ZIP is created on your device, and the password never leaves it.',
      },
    ],
    goodToKnow: [
      'Email can make attachments 37% larger on the way. So for a limit of 25 MB, the ZIP is 18.2 MB at most.',
      "A password can have up to 99 English letters, digits and symbols. Programs don't agree on other letters.",
      "Hidden data can be removed from PDFs, JPG, PNG and WebP. Word files, videos and others aren't checked.",
      'Duplicate names get a number, like report (2).pdf.',
      "Up to 1,000 files and 500 MB at once. Folders can't be added, only the files in them.",
    ],
  },
  name: 'Create ZIP',
  summary: 'Put files into one ZIP.',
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
        choices: { none: 'No password', aes: 'Password' },
        hints: {
          none: 'Anyone can open it.',
          aes: 'AES-256. To open it, Windows needs a program such as 7-Zip, and a phone needs an app.',
        },
      },
      hideNames: { label: 'Hide file names too' },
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
      megabytes: { label: 'Email size limit in MB' },
      thinScans: {
        label: 'Let scans go below 120 pixels per inch, which can make small print hard to read',
      },
      clean: { label: 'Remove hidden data from PDFs and camera data from photos' },
    },
    says: {
      folder: "This is a folder, or it can't be read. Add the files themselves.",
      letters: 'Use only English letters, digits and symbols, 99 at most.',
      leftTitle: 'Some files still have hidden data',
      leftWhy: "No ZIP has been created yet. Hidden data couldn't be removed from these files:",
      'why-locked': 'It needs a password to open.',
      'why-signed': 'It has a digital signature, which would be lost.',
      'why-kind': "This image format isn't supported here.",
      'why-refused': "A copy without hidden data couldn't be created.",
      leaveOut: { one: 'Leave this file out', other: 'Leave these files out' },
      asTheyAre: { one: 'Add it unchanged', other: 'Add them unchanged' },
      packed: { one: '{count} file, {size} in total', other: '{count} files, {size} in total' },
      'opens-none': 'Windows, macOS, iPhone and Android open it without another program.',
      'opens-aes':
        'It has a password (AES-256). To open it, Windows needs a program such as 7-Zip, and a phone needs an app.',
      fits: 'It fits the email limit of {limit}.',
      tooLarge:
        "It doesn't fit the email limit of {limit}. The ZIP is {size}, and {room} is the most that fits. Send fewer files at once.",
      smaller: { one: '{count} file was made smaller', other: '{count} files were made smaller' },
      change: '{before} to {after}, {saving} smaller',
      nothingSmaller: 'No file had to be made smaller.',
      noneSmaller: 'No file was made smaller.',
      cleaned: {
        one: '{count} PDF or image was checked, and the hidden data found was removed.',
        other: '{count} PDFs and images were checked, and the hidden data found was removed.',
      },
      others: {
        one: "{count} other file wasn't checked. It may still have hidden data.",
        other: "{count} other files weren't checked. They may still have hidden data.",
      },
      packedAsTheyWere: 'Added with their hidden data',
      wereLeftOut: 'Left out',
      twoSteps:
        'The file names are hidden. To open it, extract the ZIP inside with the password, then open that one.',
      sizeTitle: "It doesn't fit in one email",
      sizeWhy:
        'No ZIP has been created yet, and no file has been changed. For an email limit of {limit}, {room} is the most that fits. Even with every file at its smallest, the ZIP would be {least}.',
      tooLargeAlone: {
        one: "This file is too large for an email, even at its smallest. Several ZIPs don't help, so it would be left out:",
        other:
          "These files are too large for an email, even at their smallest. Several ZIPs don't help, so they would be left out:",
      },
      mustShrink: {
        one: 'To fit in an email, this file has to be made smaller:',
        other: 'To fit in an email, these files have to be made smaller:',
      },
      scansKept:
        'Scans keep at least 120 pixels per inch. You can change that under “More options”.',
      sendSeveral: {
        one: 'Create {count} ZIP for email',
        other: 'Create {count} ZIPs, one per email',
      },
      sendOne: { one: 'Add it unchanged, {size}', other: 'Create one ZIP anyway, {size}' },
      severalDone: { one: 'Your ZIP is ready', other: 'Your {count} ZIPs are ready' },
      eachFits: {
        one: 'It fits the email limit of {limit}.',
        other: 'Each ZIP fits the email limit of {limit}. Send one per email.',
      },
      stayedOut: {
        one: "Left out, because it's too large for an email",
        other: "Left out, because they're too large for an email",
      },
      changeScans:
        '{before} to {after}, {saving} smaller. Its scans now have {dpi} pixels per inch.',
      saveAll: { one: 'Save the ZIP', other: 'Save all {count} ZIPs' },
      mayAsk: 'Your browser may ask you to allow several downloads.',
      oneOf: 'files {number} of {total}.zip',
    },
  },
  variants: {},
};
