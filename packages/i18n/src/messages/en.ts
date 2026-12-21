import type { Catalogue } from '../format.ts';

/** The reference catalogue: its keys and placeholders define what every locale must have. */
export const en = {
  'nav.skip': 'Skip to main content',
  'nav.language': 'Language',
  'home.title': 'Free and private PDF tools',
  'home.description':
    'Free PDF tools in English and Arabic. No accounts, and your documents are never shared with third parties.',
  'home.intro':
    'Work with PDF files for free, without an account. Your documents are never shared with third parties.',
  'home.tools': 'Tools',
  'home.empty': 'The first tools are on the way.',
  'tool.workspace': 'Workspace: {tool}',
  'tool.howTo': { one: 'How to use it, in {count} step', other: 'How to use it, in {count} steps' },
  'tool.faq': 'Frequently asked questions',
  'merge.choose': 'Choose two or more PDF files, or drop them here',
  'merge.files': 'Chosen files, in merge order',
  'merge.start': 'Merge files',
  'merge.working': 'Merging your files…',
  'merge.done': 'Your merged file is ready.',
  'merge.download': 'Download merged PDF',
  'error.too-large': 'These files are too large for this browser. Try smaller files.',
  'error.password-required': 'One of the files is protected with a password. Unlock it first.',
  'error.not-a-pdf': 'One of the files is not a PDF, or is damaged.',
  'error.engine-failed': 'Something went wrong. Reload the page and try again.',
  'footer.source': 'Source code (version {revision})',
  'footer.notices': 'Third-party notices',
} as const satisfies Catalogue;
