import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'PDF schwärzen kostenlos online - ohne Anmeldung',
    description:
      'Schwärzen Sie Text, Namen und Bilder in einer PDF endgültig. Was unter einem Balken liegt, wird entfernt, nicht nur verdeckt. Ohne Hochladen.',
    h1: 'PDF schwärzen',
    intro:
      'Ziehen Sie Balken über alles, was niemand lesen soll, Text wie Bilder. Was darunter liegt, wird gelöscht und nicht nur verdeckt. Bevor Sie das Ergebnis bekommen, wird es geprüft.',
    howTo: [
      'Ziehen Sie Balken über alles, was weg soll, etwas breiter als die Wörter.',
      'Klicken Sie auf „PDF schwärzen“. Prüfen Sie Seiten und Liste.',
      'Laden Sie die Datei herunter, und verwahren Sie das Original sicher.',
    ],
    faq: [
      {
        question: 'Ist der Text wirklich weg?',
        answer:
          'Ja. Viele Programme zeichnen nur einen Balken darüber. Hier wird der Text entfernt, und bliebe unter einem Balken etwas übrig, bekämen Sie keine Datei.',
      },
      {
        question: 'Wird derselbe Name auch auf anderen Seiten entfernt?',
        answer:
          'Nur, was Sie markieren. Danach sehen Sie, wo dieselben Wörter noch stehen, und können sie auch markieren. Bilder und andere Schreibweisen werden nicht durchsucht.',
        next: {
          text: 'Kommentare, Anhänge und nicht sichtbaren Text finden Sie hier: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Lässt sich erraten, was da stand?',
        answer:
          'Manchmal. Die Länge eines Balkens verrät etwas über die Länge des Wortes. Machen Sie Balken breiter als die Wörter, oder nehmen Sie die ganze Zeile.',
      },
      {
        question: 'Geht das auch bei Scans?',
        answer:
          'Ja. Der Teil des Bildes wird gelöscht, samt durchsuchbarem Text darunter. Ob dasselbe auf anderen Seiten noch einmal steht, prüfen Sie dort selbst.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät geschwärzt.',
      },
    ],
    goodToKnow: [
      'Lesezeichen, Anhänge, Skripte, Eigenschaften und Angaben für Screenreader werden immer aus der ganzen Datei entfernt. Dort können Wörter stecken. Die Datei ist danach weniger barrierefrei.',
      'Digitale Signaturen werden entfernt. Ein Formularfeld, das ein Balken berührt, verschwindet ganz, überall wo sein Inhalt steht.',
      'Prüfen Sie selbst nach: Versuchen Sie, Text unter einem Balken zu markieren oder zu kopieren. Da darf nichts sein.',
      'Lässt sich etwas nicht sicher entfernen, bekommen Sie keine Datei. Wandeln Sie die Seiten in Bilder um, machen Sie eine PDF daraus und schwärzen Sie diese.',
    ],
  },
  name: 'PDF schwärzen',
  summary: 'Entfernt Text und Bilder endgültig, statt sie zu verdecken.',
  keywords: [
    'unkenntlich machen',
    'text entfernen',
    'zensieren',
    'balken',
    'namen',
    'anonymisieren',
    'schwaerzen',
  ],
  labels: {
    start: 'PDF schwärzen',
    working: 'Wird geschwärzt und geprüft…',
    done: 'Geschwärzt. Prüfen Sie jede Seite vor dem Herunterladen.',
    options: {
      colour: { label: 'Farbe der Balken', choices: { black: 'Schwarz', white: 'Weiß' } },
    },
  },
  variants: {},
};
