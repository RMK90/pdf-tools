import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: 'Bild umwandeln kostenlos - JPG, PNG, WebP und mehr',
    description:
      'Ein Bild oder viele auf einmal in JPG, PNG oder WebP umwandeln. Auch GIF und BMP werden gelesen. Kostenlos, ohne Anmeldung und ohne Hochladen.',
    h1: 'Bild umwandeln',
    intro:
      'Machen Sie aus Bildern JPG, PNG oder WebP, einzeln oder viele auf einmal. Auch GIF- und BMP-Dateien werden gelesen.',
    howTo: [
      'Fügen Sie Bilder hinzu, auch in verschiedenen Formaten.',
      'Wählen Sie das neue Format.',
      'Klicken Sie auf „Bilder umwandeln“. Laden Sie sie einzeln oder als ZIP herunter.',
    ],
    faq: [
      {
        question: 'Welches Format soll ich nehmen?',
        answer:
          'JPG für Fotos: klein und überall nutzbar. PNG für Screenshots und Logos: exakt, mit Transparenz. WebP für Websites: meist am kleinsten, aber nicht jedes Programm öffnet es.',
      },
      {
        question: 'Verlieren Bilder an Qualität?',
        answer:
          'Bei PNG nicht. JPG und WebP werden in hoher Qualität gespeichert, einen Unterschied sollten Sie nicht sehen.',
      },
      {
        question: 'Entfernt das Umwandeln in PNG den Hintergrund?',
        answer:
          'Nein. Transparente Bereiche bleiben in PNG und WebP transparent und werden in JPG weiß. Neue entstehen nicht.',
      },
      {
        question: 'Werden meine Bilder hochgeladen?',
        answer: 'Nein. Sie werden auf Ihrem Gerät umgewandelt.',
      },
    ],
    goodToKnow: [
      'Gelesen werden JPG, JPEG, JFIF, PNG, WebP, GIF und BMP. AVIF und HEIC gehen nur in Browsern, die sie anzeigen können.',
      'Ort und Kameradaten werden entfernt. Hat ein Bild schon das gewählte Format, bleibt es unverändert, samt diesen Angaben.',
      'Manche Browser können WebP nicht speichern. Dann bekommen Sie eine Meldung und keine Datei im falschen Format.',
      'Brauchen Sie die Bilder in einem Dokument? Machen Sie eine PDF daraus.',
    ],
  },
  name: 'Bilder umwandeln',
  summary: 'Bilder in JPG, PNG oder WebP umwandeln.',
  keywords: [
    'bild umwandeln in jpg',
    'bild umwandeln in png',
    'konvertieren',
    'konverter',
    'jpg',
    'jpeg',
    'png',
    'webp',
    'jfif',
    'avif',
    'gif',
    'bmp',
    'foto',
    'bildformat',
  ],
  labels: {
    start: 'Bilder umwandeln',
    working: 'Wird umgewandelt…',
    done: 'Ihre Bilder sind fertig',
    options: {
      format: {
        label: 'Neues Format',
        choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
        hints: {
          jpg: 'Klein, für Fotos. Transparente Bereiche werden weiß.',
          png: 'Exakt, für Zeichnungen und Screenshots. Entfernt keinen Hintergrund.',
          webp: 'Meist am kleinsten. Nicht jedes Programm öffnet es.',
        },
      },
    },
  },
  variants: convertImagePages,
};
