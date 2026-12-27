import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'PDF-Formular nicht mehr bearbeitbar machen - kostenlos',
    description:
      'Machen Sie Formularfelder und Kommentare zu einem festen Teil der Seite, damit sie niemand versehentlich ändert. Kostenlos und ohne Hochladen.',
    h1: 'PDF-Formular unveränderbar speichern',
    intro:
      'Felder, Kommentare und Zeichnungen werden fester Teil der Seite. So sieht die PDF überall gleich aus und druckt überall gleich. Nichts wird hochgeladen.',
    howTo: [
      'Wählen Sie Formularfelder, Kommentare oder beides.',
      'Klicken Sie auf „Unveränderbar speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Was passiert mit den Feldern?',
        answer:
          'Felder, Kommentare und Stempel liegen über der Seite. Hier werden sie hineingezeichnet. Sie sehen gleich aus, lassen sich aber nicht mehr per Klick ausfüllen, verschieben oder löschen.',
      },
      {
        question: 'Kann ich das rückgängig machen?',
        answer:
          'Nein. Heben Sie Ihr Original auf, wenn Sie Formular oder Kommentare später noch ändern möchten.',
      },
      {
        question: 'Kann danach wirklich niemand mehr etwas ändern?',
        answer:
          'Doch, mit einem PDF-Editor. Verhindert werden versehentliche Änderungen, die Seite selbst lässt sich weiter bearbeiten.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Alles geschieht auf Ihrem Gerät.',
      },
    ],
    goodToKnow: [
      'PDF-Formular ausfüllen und unveränderbar speichern: Das geht in einem Schritt auch mit „PDF-Formular ausfüllen“.',
      'Text in einer geschlossenen Notiz geht verloren, nur ihr Symbol bleibt. Markierungen, Zeichnungen, Stempel und Textfelder bleiben, wie Sie sie sehen.',
      'Links, Lesezeichen und markierbarer Text bleiben. Aus den Seiten werden keine Bilder.',
      'Eine digitale Signatur wird ungültig, weil sich die Datei ändert. Signieren Sie deshalb erst danach.',
      'Um etwas endgültig zu verbergen, schwärzen Sie es. Was darunter liegt, wird hier nicht entfernt.',
    ],
  },
  name: 'Unveränderbar speichern',
  summary: 'Macht Felder und Kommentare zum festen Teil der Seite.',
  keywords: [
    'nicht bearbeitbar',
    'schreibgeschützt',
    'kommentare',
    'felder sperren',
    'pdf formular ausfüllen und unveränderbar speichern',
    'verflachen',
    'drucken',
  ],
  labels: {
    start: 'Unveränderbar speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      what: {
        label: 'Was soll unveränderbar werden?',
        choices: {
          both: 'Formularfelder und Kommentare',
          forms: 'Nur Formularfelder',
          comments: 'Nur Kommentare und Zeichnungen',
        },
      },
    },
  },
  variants: {},
};
