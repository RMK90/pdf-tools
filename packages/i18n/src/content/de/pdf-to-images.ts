import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Klicken Sie auf die Seiten, die Sie brauchen, oder behalten Sie alle.',
  'Wählen Sie eine Auflösung.',
  'Klicken Sie auf „In Bilder umwandeln“ und laden Sie das Ergebnis herunter.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `PDF in ${format} umwandeln kostenlos online - ohne Anmeldung`,
  h1: `PDF in ${format} umwandeln`,
  intro: `Speichern Sie jede Seite Ihrer PDF als ${format}-Bild. ${line}`,
  howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
    title: 'PDF in Bild umwandeln kostenlos - PDF in JPG oder PNG',
    description:
      'Wandeln Sie PDF-Seiten in JPG oder PNG um, in hoher Auflösung bis 300 dpi. Alle Seiten oder nur einige. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'PDF in Bilder umwandeln',
    intro:
      'Speichern Sie jede Seite als Bild, oder nur die Seiten, die Sie auswählen. Sie haben die Wahl zwischen JPG und PNG, mit bis zu 300 dpi.',
    howTo: [
      'Wählen Sie Seiten aus, oder behalten Sie alle.',
      'Wählen Sie JPG oder PNG und eine Auflösung.',
      'Klicken Sie auf „In Bilder umwandeln“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Soll ich JPG oder PNG nehmen?',
        answer:
          'JPG für Fotos und Scans: Die Dateien sind klein. PNG für Text und Zeichnungen: Die Kanten sind sauber, die Dateien aber größer.',
      },
      {
        question: 'Welche Auflösung brauche ich?',
        answer:
          'Zum Drucken 300 dpi. Auf den meisten Bildschirmen sind 150 dpi scharf, und für einen kurzen Blick genügen 72 dpi.',
      },
      {
        question: 'Kann ich die Fotos aus einer PDF extrahieren?',
        answer:
          'Hier nicht. Sie bekommen ein Bild jeder ganzen Seite, nicht die einzelnen Fotos darauf.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Die Bilder entstehen auf Ihrem Gerät.',
      },
    ],
    goodToKnow: [
      'Sehr große Seiten, etwa Plakate, passen bei 300 dpi vielleicht nicht in den Speicher des Browsers. Eine niedrigere Auflösung hilft.',
      'Text in einem Bild lässt sich nicht markieren oder durchsuchen, und Links funktionieren nicht mehr. Behalten Sie die PDF.',
      'Seiten bekommen immer einen weißen Hintergrund, auch in PNG.',
      'Einträge in Formularen und Kommentare auf der Seite sind im Bild zu sehen.',
    ],
  },
  name: 'PDF in Bilder',
  summary: 'PDF-Seiten als JPG oder PNG speichern.',
  keywords: [
    'pdf in jpg',
    'jpeg',
    'png',
    'foto',
    'pdf in bild umwandeln hohe auflösung',
    'konvertieren',
    'exportieren',
  ],
  labels: {
    start: 'In Bilder umwandeln',
    working: 'Wird umgewandelt…',
    done: 'Ihre Bilder sind fertig',
    options: {
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Kleine Dateien. Gut für Fotos und Scans.',
          png: 'Exakt, aber mit größeren Dateien.',
        },
      },
      dpi: {
        label: 'Auflösung',
        choices: { '72': '72 dpi', '150': '150 dpi', '300': '300 dpi' },
        hints: {
          '72': 'Für einen kurzen Blick am Bildschirm.',
          '150': 'Scharf auf den meisten Bildschirmen.',
          '300': 'Zum Drucken.',
        },
      },
    },
  },
  variants: {
    jpg: variant('JPG', pdfToPicturesFacts.jpg, 'JPG ist klein und öffnet sich überall.'),
    png: variant('PNG', pdfToPicturesFacts.png, 'PNG gibt Text und Zeichnungen exakt wieder.'),
  },
};
