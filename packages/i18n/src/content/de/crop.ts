import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'PDF zuschneiden kostenlos online - Ränder entfernen',
    description:
      'Schneiden Sie PDF-Seiten mit einem Rahmen, genauen Rändern oder automatisch zu. Der Rest wird ausgeblendet, nicht gelöscht. Kostenlos, ohne Hochladen.',
    h1: 'PDF zuschneiden',
    intro:
      'Ziehen Sie einen Rahmen um den Teil, den Sie brauchen, oder schneiden Sie jede Seite auf ihren Inhalt zu. Der Rest wird ausgeblendet, nicht aus der Datei gelöscht.',
    howTo: [
      'Ziehen Sie einen Rahmen, oder wählen Sie „Auf Inhalt zuschneiden“.',
      'Mit „Nur diese Seite“ bekommt eine Seite ihren eigenen Rahmen.',
      'Klicken Sie auf „PDF zuschneiden“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wird der abgeschnittene Teil gelöscht?',
        answer:
          'Nein, er ist nur ausgeblendet und noch in der Datei. Mit einem PDF-Editor lässt er sich wieder einblenden. Für private Angaben eignet sich Zuschneiden daher nicht.',
      },
      {
        question: 'Wie lösche ich den ausgeblendeten Teil endgültig?',
        answer:
          'Wandeln Sie die zugeschnittene PDF in Bilder um und erstellen Sie daraus eine neue PDF. Der Text lässt sich dann nicht mehr markieren.',
        next: {
          text: 'Private Angaben entfernen Sie aus der Datei selbst mit: {page}',
          tool: 'redact',
        },
      },
      {
        question: 'Warum wird mein Scan nicht zugeschnitten?',
        answer:
          'Dunkle Ränder und Flecken zählen als Inhalt. Ziehen Sie stattdessen einen Rahmen, oder geben Sie genaue Ränder ein.',
      },
      {
        question: 'Wie speichere ich nur einige Seiten einer PDF?',
        answer:
          'Mit „Seiten aus einer PDF extrahieren“. Zuschneiden ändert nur, wie viel Sie von jeder Seite sehen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät zugeschnitten.',
      },
    ],
    goodToKnow: [
      'Der Rahmen passt sich der Seite an. Einer genügt also für verschiedene Seitengrößen. Eingegebene Ränder sind auf jeder Seite gleich breit.',
      'Beim Zuschneiden auf den Inhalt bekommt jede Seite ihre eigene Größe. Leere Seiten bleiben, wie sie sind.',
    ],
  },
  name: 'PDF zuschneiden',
  summary: 'Ränder von PDF-Seiten abschneiden.',
  keywords: [
    'ränder entfernen',
    'rand abschneiden',
    'beschneiden',
    'weißer rand',
    'seitengröße',
    'ausschnitt',
  ],
  labels: {
    start: 'PDF zuschneiden',
    working: 'Wird zugeschnitten…',
    done: 'Ihre PDF-Datei ist fertig. Der Rest ist ausgeblendet, nicht gelöscht.',
    options: {
      top: { label: 'Oben in mm' },
      right: { label: 'Rechts in mm' },
      bottom: { label: 'Unten in mm' },
      left: { label: 'Links in mm' },
      space: { label: 'Platz um den Inhalt in mm' },
    },
  },
  variants: {},
};
