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
  'footer.source': 'Source code (version {revision})',
} as const satisfies Catalogue;
