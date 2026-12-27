import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'PDF glätten online - Formular nicht mehr bearbeitbar machen',
    description:
      'Glätten Sie eine PDF: Formularfelder und Kommentare werden fester Teil der Seite, und niemand ändert sie versehentlich. Kostenlos, ohne Hochladen.',
    h1: 'PDF glätten',
    intro:
      'Felder, Kommentare und Zeichnungen werden fester Teil der Seite. So sieht die PDF überall gleich aus und druckt überall gleich. Nichts wird hochgeladen.',
    howTo: [
      'Wählen Sie Formularfelder, Kommentare oder beides.',
      'Klicken Sie auf „PDF glätten“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Was bedeutet PDF glätten?',
        answer:
          'Felder, Kommentare und Stempel liegen über der Seite. Beim Glätten werden sie hineingezeichnet. Sie sehen gleich aus, lassen sich aber nicht mehr per Klick ausfüllen, verschieben oder löschen.',
      },
      {
        question: 'PDF glätten für den Druck?',
        answer:
          'Das hilft, wenn ein Drucker Einträge oder Stempel weglässt: Danach gehören sie zur Seite. Transparenzen und Ebenen einer Druckvorlage bleiben, wie sie sind.',
      },
      {
        question: 'Kann danach wirklich niemand mehr etwas ändern?',
        answer:
          'Doch, mit einem PDF-Editor. Verhindert werden nur versehentliche Änderungen. Rückgängig machen lässt sich das Glätten nicht, heben Sie also Ihr Original auf.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Alles geschieht auf Ihrem Gerät.',
      },
    ],
    goodToKnow: [
      'Mit „PDF-Formular ausfüllen“ füllen Sie ein Formular aus und fügen die Antworten in einem Schritt fest ein.',
      'Text in einer geschlossenen Notiz geht verloren, nur ihr Symbol bleibt. Markierungen, Zeichnungen, Stempel und Textfelder bleiben, wie Sie sie sehen.',
      'Links, Lesezeichen und markierbarer Text bleiben. Aus den Seiten werden keine Bilder.',
      'Eine digitale Signatur wird ungültig, weil sich die Datei ändert. Signieren Sie deshalb erst danach.',
      'Um etwas endgültig zu verbergen, schwärzen Sie es. Was darunter liegt, wird hier nicht entfernt.',
    ],
  },
  name: 'PDF glätten',
  summary: 'Macht Felder und Kommentare zum festen Teil der Seite.',
  keywords: [
    'nicht bearbeitbar',
    'schreibgeschützt',
    'kommentare',
    'felder sperren',
    'pdf formular nicht mehr bearbeitbar machen',
    'pdf formular schreibgeschützt speichern',
    'unveränderbar',
    'was bedeutet pdf glätten',
    'pdf glätten für druck',
    'pdf glaetten',
    'verflachen',
    'drucken',
  ],
  labels: {
    start: 'PDF glätten',
    working: 'PDF wird geglättet…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      what: {
        label: 'Was soll geglättet werden?',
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
