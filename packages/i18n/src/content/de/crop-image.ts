import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Bild zuschneiden online kostenlos - Maß oder Kreis',
    description:
      'Schneiden Sie ein Foto mit einem Rahmen zu, auf ein genaues Maß in Pixeln oder Zentimetern oder als Kreis. Kostenlos, und nichts wird hochgeladen.',
    h1: 'Bild zuschneiden',
    intro:
      'Ziehen Sie einen Rahmen um den Teil, der bleiben soll. Oder wählen Sie eine Form wie Quadrat oder Kreis, oder ein Maß wie 4 × 6 cm. Nichts wird hochgeladen.',
    howTo: [
      'Ziehen Sie einen Rahmen und passen Sie ihn an den Ecken an.',
      'Oder wählen Sie Form oder Maß, etwa „Quadrat“ oder „4 × 6 cm“.',
      'Klicken Sie auf „Bild zuschneiden“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie schneide ich ein Foto auf 4 × 6 cm zu?',
        answer:
          'Wählen Sie „4 × 6 cm“ und verschieben Sie den Rahmen. Das Bild wird mit 300 dpi gespeichert und hat dieses Maß, wenn Sie in Originalgröße drucken.',
      },
      {
        question: 'Wie schneide ich ein Bild rund zu?',
        answer:
          'Wählen Sie „Kreis“. Sie bekommen ein PNG mit durchsichtigen Ecken, denn JPG kann das nicht.',
      },
      {
        question: 'Wird das Foto dadurch unschärfer?',
        answer:
          'Bei freier oder fester Form nicht: Die Pixel, die bleiben, sind unverändert. Bei einem genauen Maß muss ein kleiner Rahmen vergrößert werden, und das wird Ihnen dann gesagt.',
      },
      {
        question: 'Taugt das für ein Passfoto?',
        answer:
          'Sie bekommen das Maß, das Sie wählen, mehr nicht. Die Vorschriften sind je nach Land verschieden. Prüfen Sie, was die Behörde verlangt.',
      },
      {
        question: 'Wird mein Bild hochgeladen?',
        answer: 'Nein. Es wird auf Ihrem Gerät zugeschnitten.',
      },
    ],
    goodToKnow: [
      'Der abgeschnittene Teil ist in der neuen Datei nicht mehr enthalten, ebenso wenig Ort und Kameradaten. Ihr Original bleibt unverändert.',
      'Mit der Tastatur: Tab führt zum Rahmen, Pfeiltasten verschieben ihn, und mit Umschalt ändern sie seine Größe.',
    ],
  },
  name: 'Bild zuschneiden',
  summary: 'Schneidet auf einen Ausschnitt, ein Maß oder einen Kreis zu.',
  keywords: [
    'foto zuschneiden',
    'ausschneiden',
    'ausschnitt',
    'kreis',
    'rund',
    'quadrat',
    '4x6',
    'beschneiden',
    'passfoto',
  ],
  labels: {
    start: 'Bild zuschneiden',
    working: 'Wird zugeschnitten…',
    done: 'Ihr Bild ist fertig',
    options: {
      shape: {
        label: 'Form und Größe',
        choices: {
          free: 'Freie Form',
          '1x1': 'Quadrat',
          '4x5': '4:5',
          '3x2': '3:2',
          '16x9': '16:9',
          '9x16': '9:16',
          round: 'Kreis',
          '4x6cm': '4 × 6 cm',
          cm: 'Zentimeter',
          pixels: 'Pixel',
        },
      },
      widthCm: { label: 'Breite in Zentimetern' },
      heightCm: { label: 'Höhe in Zentimetern' },
      width: { label: 'Breite in Pixeln' },
      height: { label: 'Höhe in Pixeln' },
      format: {
        label: 'Format',
        choices: { same: 'Wie das Original', jpg: 'JPG', png: 'PNG' },
      },
    },
  },
  variants: idPhotoPages,
};
