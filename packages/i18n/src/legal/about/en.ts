import type { LegalText } from '../types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money = {
  without:
    'Ads will pay for this site. None are shown yet. When they are, Google will learn which page you opened, but ads can’t read your file.',
  withAds:
    'Ads pay for this site. Google learns which page you opened, but ads can’t read your file.',
};

export const en = (ads: keyof typeof money): LegalText => ({
  title: 'About this site',
  description:
    'Free PDF and image tools that run in your browser. Read who pays for them, where the code is, and how to check that your files stay on your device.',
  h1: 'About this site',
  intro:
    '{operator} is a set of free tools for PDFs and images. They run in your browser, so your files stay on your device.',
  sections: [
    {
      id: 'tools',
      heading: 'What you can do here',
      body: [
        'Merge, split, compress, convert, sign and edit PDFs, or resize and convert images. Every tool is free, in English and Arabic, and you don’t need to sign up.',
      ],
    },
    { id: 'money', heading: 'Who pays for it', body: [money[ads]] },
    {
      id: 'code',
      heading: 'The code is open',
      body: [
        'Anyone can read how the tools work. This page was built from {source}, under the AGPL-3.0-or-later licence.',
      ],
    },
    {
      id: 'check',
      heading: 'Check the privacy claim yourself',
      body: [
        [
          'Open a tool and add a file.',
          'Go offline: turn off Wi-Fi, or unplug the cable.',
          'Run the tool and save the result.',
        ],
        'It still works, because your own device does the work. To look closer, watch the network tab in your browser’s developer tools: your file isn’t in any request.',
      ],
    },
    {
      id: 'contact',
      heading: 'Contact',
      body: [
        'Something not working, or a tool you miss? Write to {email}. Please don’t attach private files.',
      ],
    },
  ],
});
