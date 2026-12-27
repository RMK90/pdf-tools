import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: 'Bild umwandeln kostenlos - JPG, PNG, WebP und mehr',
    description:
      'Wandeln Sie ein Bild oder viele auf einmal in JPG, PNG oder WebP um. Auch GIF und BMP werden gelesen. Kostenlos, ohne Anmeldung und ohne Hochladen.',
    h1: 'Bild umwandeln',
    intro:
      'Hier können Sie ein Bild in JPG umwandeln, ein Bild in PNG umwandeln oder in WebP, einzeln oder viele zugleich. Alles läuft in Ihrem Browser, nichts wird hochgeladen.',
    howTo: [
      'Fügen Sie Bilder hinzu, auch in verschiedenen Formaten.',
      'Wählen Sie das neue Format.',
      'Klicken Sie auf „Bilder umwandeln“. Laden Sie sie einzeln oder als ZIP herunter.',
    ],
    faq: [
      {
        question: 'Welches Format soll ich nehmen?',
        answer:
          'JPG für Fotos: klein und überall angenommen. PNG für Screenshots und Logos: exakt, mit durchsichtigen Stellen. WebP für Websites: meist am kleinsten, aber nicht jedes Programm öffnet es.',
      },
      {
        question: 'Verlieren Bilder an Qualität?',
        answer:
          'In PNG nicht. JPG und WebP werden in hoher Qualität gespeichert, einen Unterschied sollten Sie nicht sehen.',
      },
      {
        question: 'Entfernt PNG den Hintergrund?',
        answer:
          'Nein. Durchsichtige Stellen bleiben in PNG und WebP durchsichtig und werden in JPG weiß. Neue entstehen nicht.',
      },
      {
        question: 'Werden meine Bilder hochgeladen?',
        answer: 'Nein. Sie werden auf Ihrem Gerät umgewandelt.',
      },
    ],
    goodToKnow: [
      'Gelesen werden JPG, JPEG, JFIF, PNG, WebP, GIF und BMP. AVIF und HEIC gehen nur in Browsern, die sie anzeigen können.',
      'Ort und Kameradaten werden entfernt. Hat ein Bild schon das gewählte Format, kommt es unverändert zurück, samt diesen Angaben.',
      'Manche Browser können WebP nicht speichern. Dann bekommen Sie eine Meldung und keine Datei im falschen Format.',
      'Brauchen Sie die Bilder in einem Dokument? Machen Sie eine PDF daraus.',
    ],
  },
  name: 'Bilder umwandeln',
  summary: 'Macht aus Bildern JPG, PNG oder WebP, viele auf einmal.',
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
          jpg: 'Klein, für Fotos. Durchsichtige Stellen werden weiß.',
          png: 'Exakt, für Zeichnungen und Screenshots. Entfernt keinen Hintergrund.',
          webp: 'Meist am kleinsten. Nicht jedes Programm öffnet es.',
        },
      },
    },
  },
  variants: convertImagePages,
};
