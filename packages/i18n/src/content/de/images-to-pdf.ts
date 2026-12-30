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
  intro: `Machen Sie aus einem oder mehreren ${format}-Bildern eine PDF, mit einem Bild pro Seite. ${line}`,
  howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'Bild in PDF umwandeln kostenlos - JPG, PNG und WebP',
    description:
      'Aus JPG, PNG und WebP wird eine PDF, mit einem Bild pro Seite und in Ihrer Reihenfolge. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'Bilder in PDF umwandeln',
    intro:
      'Fügen Sie mehrere Bilder zu einer PDF zusammen, mit einem Bild pro Seite. Fotos behalten ihre Qualität und stehen richtig herum.',
    howTo,
    faq: [
      {
        question: 'Welche Bildformate werden unterstützt?',
        answer:
          'JPG, PNG, WebP, GIF und BMP. HEIC-Fotos vom iPhone funktionieren in Browsern, die sie anzeigen können, etwa Safari. In anderen Browsern speichern Sie sie vorher als JPG.',
      },
      {
        question: 'Verlieren meine Bilder an Qualität?',
        answer:
          'JPG und PNG nicht: Jeder Pixel bleibt erhalten. WebP und HEIC werden in hoher Qualität neu gespeichert, einen Unterschied sollten Sie nicht sehen.',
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
      'Ort, Datum und Kameradaten eines Fotos werden nicht in die PDF übernommen.',
      'Transparente Bereiche bleiben transparent. Von einem animierten GIF wird nur das erste Bild verwendet.',
      'Sehr große Fotos in WebP und HEIC können am Smartphone etwas Auflösung verlieren.',
      'Die PDF ist etwa so groß wie die Bilder darin. Komprimieren Sie sie danach, wenn ein Formular die Größe begrenzt.',
    ],
  },
  name: 'Bilder in PDF',
  summary: 'Bilder zu einer PDF zusammenfügen.',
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
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'Fotos werden unverändert eingefügt, ohne Qualitätsverlust.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Jeder Pixel und die Transparenz bleiben erhalten.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      'Praktisch für Bilder von Websites, die viele Programme nicht öffnen.',
    ),
  },
};
