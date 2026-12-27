import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Ziehen Sie die Bilder in die richtige Reihenfolge.',
  'Wählen Sie Seitengröße und Rand.',
  'Klicken Sie auf „PDF erstellen“ und laden Sie die Datei herunter.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `${format} in PDF umwandeln kostenlos online - ohne Anmeldung`,
  h1: `${format} in PDF umwandeln`,
  intro: `Machen Sie aus einem oder mehreren ${format}-Bildern eine PDF-Datei, je Bild eine Seite. ${line} Nichts wird hochgeladen.`,
  howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'Bild in PDF umwandeln kostenlos - JPG, PNG und WebP',
    description:
      'Aus JPG, PNG und WebP wird eine PDF-Datei, je Bild eine Seite, in Ihrer Reihenfolge. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'Bilder in PDF umwandeln',
    intro:
      'Aus mehreren Bildern wird eine PDF-Datei, je Bild eine Seite. Fotos behalten ihre Qualität und stehen richtig herum. Nichts wird hochgeladen.',
    howTo,
    faq: [
      {
        question: 'Welche Bildformate gehen?',
        answer:
          'JPG, PNG, WebP, GIF und BMP. HEIC-Fotos vom iPhone gehen in Browsern, die sie anzeigen können, etwa Safari. In anderen speichern Sie sie vorher als JPG.',
      },
      {
        question: 'Verlieren meine Bilder an Qualität?',
        answer:
          'JPG und PNG nicht: Jeder Pixel bleibt. WebP und HEIC werden in hoher Qualität neu gespeichert, einen Unterschied sollten Sie nicht sehen.',
      },
      {
        question: 'Kann ich mehrere Bilder auf eine Seite setzen?',
        answer: 'Nein. Jedes Bild bekommt eine eigene Seite, in der Reihenfolge der Liste.',
      },
      {
        question: 'Werden meine Bilder hochgeladen?',
        answer: 'Nein. Die PDF-Datei wird auf Ihrem Gerät erstellt.',
      },
    ],
    goodToKnow: [
      'Ort, Datum und Kameradaten eines Fotos kommen nicht in die PDF.',
      'Durchsichtige Stellen bleiben durchsichtig. Von einem bewegten GIF wird nur das erste Bild verwendet.',
      'Sehr große Fotos in WebP und HEIC können am Smartphone etwas Auflösung verlieren.',
      'Die PDF ist etwa so groß wie die Bilder darin. Komprimieren Sie sie danach, wenn ein Formular die Größe begrenzt.',
    ],
  },
  name: 'Bilder in PDF',
  summary: 'Macht aus Fotos und Bildern eine PDF-Datei.',
  keywords: [
    'jpg in pdf',
    'jpeg',
    'png',
    'foto in pdf',
    'fotos',
    'scan',
    'bild in pdf umwandeln',
    'konvertieren',
  ],
  labels: {
    start: 'PDF erstellen',
    working: 'Ihre PDF-Datei wird erstellt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      page: {
        label: 'Seitengröße',
        choices: { image: 'Wie das Bild', a4: 'A4', letter: 'Letter' },
      },
      orientation: {
        label: 'Ausrichtung',
        choices: { auto: 'Passend zum Bild', portrait: 'Hochformat', landscape: 'Querformat' },
      },
      margin: { label: 'Rand', choices: { none: 'Keiner', small: 'Schmal', large: 'Breit' } },
    },
  },
  variants: {
    jpg: variant('JPG', picturesToPdfFacts.jpg, 'Fotos kommen unverändert hinein, ohne Verlust.'),
    png: variant('PNG', picturesToPdfFacts.png, 'Jeder Pixel bleibt, und Durchsichtiges auch.'),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      'Praktisch für Bilder von Websites, die viele Programme nicht öffnen.',
    ),
  },
};
