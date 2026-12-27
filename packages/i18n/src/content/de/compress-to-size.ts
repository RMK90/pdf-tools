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
    intro: `Ihre PDF darf höchstens ${size} haben? Sie bekommen die beste Qualität, die hineinpasst, und Text bleibt Text.`,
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
      'Bringen Sie eine PDF unter eine bestimmte Größe, etwa 200 KB oder 1 MB, für Formulare mit einer Grenze. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'PDF auf eine bestimmte Größe komprimieren',
    intro:
      'Sie möchten eine PDF auf 5 MB komprimieren, oder auf 200 KB? Geben Sie die Grenze ein, und Sie bekommen die beste Qualität, die hineinpasst. Text bleibt Text, und nichts wird hochgeladen.',
    howTo: [
      'Geben Sie die höchste Größe in KB oder MB ein.',
      'Klicken Sie auf „PDF komprimieren“, vergleichen Sie und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Trifft das Ergebnis die Größe genau?',
        answer:
          'Es liegt darunter oder genau darauf, meist etwas darunter. Die Grenze wird nie überschritten, ohne dass Sie es erfahren.',
      },
      {
        question: 'Und wenn meine PDF nicht so klein wird?',
        answer:
          'Dann bekommen Sie die kleinste Fassung und ihre Größe. Versuchen Sie Bilder in Graustufen, oder teilen Sie die PDF. Alle Seiten in Bilder umzuwandeln ist der letzte Ausweg.',
      },
      {
        question: 'Hat 1 MB hier 1.000 oder 1.024 KB?',
        answer:
          'Ein KB sind hier 1.000 Byte und ein MB 1.000 KB. Wer mit 1.024 rechnet, erlaubt etwas mehr, Ihre Datei passt also auch dort.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Jede Fassung wird auf Ihrem Gerät erstellt und gemessen.',
      },
    ],
    goodToKnow: [
      'Es entstehen bis zu fünf Fassungen, und Sie bekommen die beste, die passt. Passt Ihre Datei schon, bleiben ihre Bilder unberührt.',
      'Bilder werden höchstens auf 72 dpi verkleinert. Text, Schriften und Zeichnungen schrumpfen nicht, manche Dateien werden also nicht sehr klein.',
      'Werden Seiten zu Bildern, fallen Links, Kommentare und Formularfelder weg, und Text lässt sich nicht mehr markieren oder durchsuchen.',
      'Eine Datei mit Passwort behält ihr Passwort.',
    ],
  },
  name: 'Auf Größe komprimieren',
  summary: 'Bringt eine PDF unter eine Grenze, etwa 200 KB oder 1 MB.',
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
      target: { label: 'Höchste Größe' },
      unit: { label: 'Einheit', choices: { kb: 'KB', mb: 'MB' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
