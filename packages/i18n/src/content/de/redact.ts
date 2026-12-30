import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'PDF schwärzen kostenlos online - ohne Anmeldung',
    description:
      'Schwärzen Sie Text, Namen und Bilder in einer PDF endgültig. Was unter einem Balken liegt, wird entfernt, nicht nur verdeckt. Ohne Hochladen.',
    h1: 'PDF schwärzen',
    intro:
      'Ziehen Sie Balken über alles, was niemand lesen soll. Alles darunter wird gelöscht, nicht nur verdeckt, und das Ergebnis wird geprüft, bevor Sie es bekommen.',
    howTo: [
      'Ziehen Sie Balken über alles, was entfernt werden soll, etwas breiter als die Wörter.',
      'Klicken Sie auf „PDF schwärzen“. Prüfen Sie jede Seite und die wiederholten Wörter.',
      'Laden Sie die Datei herunter, und verwahren Sie das Original sicher.',
    ],
    faq: [
      {
        question: 'Wird der Text wirklich aus der PDF entfernt?',
        answer:
          'Ja. Viele Programme zeichnen nur einen Balken darüber. Hier wird der Text entfernt, und bleibt unter einem Balken etwas übrig, bekommen Sie keine Datei.',
      },
      {
        question: 'Wird derselbe Name auch auf anderen Seiten entfernt?',
        answer:
          'Nur, was Sie markieren. Danach sehen Sie, wo dieselben Wörter noch vorkommen, und können sie ebenfalls markieren. Bilder werden nicht durchsucht, andere Schreibweisen nicht gefunden.',
        next: {
          text: 'Text unter Balken, Kommentare und Anhänge finden Sie hier: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Lässt sich erraten, was da stand?',
        answer:
          'Manchmal. Die Länge eines Balkens verrät etwas über die Länge des Wortes. Machen Sie Balken breiter als die Wörter, oder nehmen Sie die ganze Zeile.',
      },
      {
        question: 'Funktioniert das auch bei Scans?',
        answer:
          'Ja. Dieser Teil des Bildes wird gelöscht, samt durchsuchbarem Text unter dem Balken. Ob dasselbe auch auf anderen Seiten steht, prüfen Sie bitte selbst.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät geschwärzt.',
      },
    ],
    goodToKnow: [
      'Lesezeichen, Anhänge, Skripte, Eigenschaften und Screenreader-Tags werden immer mit entfernt, denn sie können dieselben Wörter enthalten. Die Datei ist danach weniger barrierefrei.',
      'Digitale Signaturen werden entfernt. Ein Formularfeld, das ein Balken berührt, wird ganz entfernt, überall, wo sein Inhalt erscheint.',
      'So prüfen Sie es selbst: Versuchen Sie, den Text unter einem Balken zu markieren oder zu kopieren. Dort darf nichts sein.',
      'Lässt sich etwas nicht sicher entfernen, bekommen Sie keine Datei. Wandeln Sie die Seiten in Bilder um, machen Sie eine PDF daraus und schwärzen Sie diese.',
    ],
  },
  name: 'PDF schwärzen',
  summary: 'Text und Bilder endgültig aus einer PDF entfernen.',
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
