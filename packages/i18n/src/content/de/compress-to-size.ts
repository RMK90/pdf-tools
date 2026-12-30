import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const size = `${String(amount)} ${unit}`;
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `PDF auf ${size} komprimieren - kostenlos online`,
    h1: `PDF auf ${size} komprimieren`,
    intro: `Bringen Sie eine PDF auf höchstens ${size}, in der besten Qualität, die hineinpasst. Text, Links und Lesezeichen bleiben unverändert.`,
    howTo: [
      `Lassen Sie die Größe bei ${size}, oder geben Sie eine andere ein.`,
      'Klicken Sie auf „PDF komprimieren“, vergleichen Sie und laden Sie die Datei herunter.',
    ],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'PDF auf bestimmte Größe komprimieren - 100 KB bis 10 MB',
    description:
      'Eine PDF auf 5 MB, 200 KB oder eine andere Größe komprimieren, für Formulare mit einer Grenze. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'PDF auf eine bestimmte Größe komprimieren',
    intro:
      'Geben Sie eine Grenze in KB oder MB ein, und Sie bekommen die beste Qualität, die hineinpasst. Text bleibt scharf und durchsuchbar.',
    howTo: [
      'Geben Sie die maximale Größe in KB oder MB ein.',
      'Klicken Sie auf „PDF komprimieren“, vergleichen Sie und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Wird die Größe genau getroffen?',
        answer:
          'Die Datei ist höchstens so groß wie Ihre Vorgabe, meist etwas kleiner. Lässt sich die Grenze nicht einhalten, wird das angezeigt.',
      },
      {
        question: 'Und wenn meine PDF nicht so klein wird?',
        answer:
          'Dann bekommen Sie die kleinste Version und sehen ihre Größe. Versuchen Sie Bilder in Graustufen, oder teilen Sie die PDF. Alle Seiten in Bilder umzuwandeln ist der letzte Ausweg.',
      },
      {
        question: 'Hat 1 MB hier 1.000 oder 1.024 KB?',
        answer:
          'Ein KB sind hier 1.000 Byte und ein MB 1.000 KB. Wer mit 1.024 rechnet, erlaubt etwas mehr, Ihre Datei passt also auch dort.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Jede Version wird auf Ihrem Gerät erstellt und gemessen.',
      },
    ],
    goodToKnow: [
      'Es entstehen bis zu fünf Versionen, und Sie bekommen die beste, die passt. Passt Ihre Datei schon, bleiben ihre Bilder unverändert.',
      'Bilder werden höchstens auf 72 dpi verkleinert. Text, Schriften und Zeichnungen schrumpfen nicht. Manche Dateien werden daher nicht sehr klein.',
      'Werden Seiten zu Bildern, fallen Links, Kommentare und Formularfelder weg, und Text lässt sich nicht mehr markieren oder durchsuchen.',
      'Eine Datei mit Passwort behält ihr Passwort.',
    ],
  },
  name: 'Auf Größe komprimieren',
  summary: 'Eine PDF auf die gewünschte Größe bringen.',
  keywords: [
    'pdf komprimieren auf 5 mb',
    'verkleinern auf',
    'bestimmte größe',
    'bestimmte groesse',
    'grenze',
    'maximal',
    '100 KB',
    '200 KB',
    '300 KB',
    '500 KB',
    '1 MB',
    '2 MB',
    '3 MB',
    '10 MB',
    'kilobyte',
    'megabyte',
  ],
  labels: {
    start: 'PDF komprimieren',
    working: 'Wird komprimiert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      target: { label: 'Maximale Größe' },
      unit: { label: 'Einheit', choices: { kb: 'KB', mb: 'MB' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
