import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Bild zuschneiden online kostenlos - Maß oder Kreis',
    description:
      'Schneiden Sie ein Foto mit einem Rahmen zu, auf eine genaue Größe in Pixeln oder Zentimetern oder als Kreis. Kostenlos, und nichts wird hochgeladen.',
    h1: 'Bild zuschneiden',
    intro:
      'Ziehen Sie einen Rahmen um den Teil, der bleiben soll, oder wählen Sie ein Quadrat, einen Kreis oder eine genaue Größe wie 4 × 6 cm.',
    howTo: [
      'Ziehen Sie einen Rahmen und passen Sie ihn an den Ecken an.',
      'Oder wählen Sie Form oder Größe, etwa „Quadrat“ oder „4 × 6 cm“.',
      'Klicken Sie auf „Bild zuschneiden“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie schneide ich ein Foto auf 4 × 6 cm zu?',
        answer:
          'Wählen Sie „4 × 6 cm“ und verschieben Sie den Rahmen. Das Bild wird mit 300 dpi gespeichert und hat genau diese Größe, wenn Sie in Originalgröße drucken.',
      },
      {
        question: 'Wie schneide ich ein Bild rund zu?',
        answer:
          'Wählen Sie „Kreis“. Sie bekommen ein PNG mit transparenten Ecken, denn JPG unterstützt keine Transparenz.',
      },
      {
        question: 'Wird das Foto beim Zuschneiden unschärfer?',
        answer:
          'Bei freier oder fester Form nicht: Die verbleibenden Pixel ändern sich nicht. Bei einer genauen Größe muss ein kleiner Ausschnitt vergrößert werden. Darauf werden Sie hingewiesen.',
      },
      {
        question: 'Eignet sich das für ein Passfoto?',
        answer:
          'Sie bekommen die Größe, die Sie wählen, mehr nicht. Die Vorschriften sind je nach Land verschieden. Prüfen Sie, was die Behörde verlangt.',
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
  summary: 'Ein Foto auf eine Form oder genaue Größe zuschneiden.',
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
