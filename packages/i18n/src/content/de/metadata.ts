import type { LocalContent } from '../types.ts';

export const metadata: LocalContent = {
  page: {
    title: 'PDF-Metadaten ändern oder entfernen - kostenlos',
    description:
      'PDF-Metadaten auslesen, ändern oder entfernen, bevor Sie eine Datei weitergeben: Titel, Verfasser, Thema und Stichwörter. Kostenlos, ohne Hochladen.',
    h1: 'PDF-Metadaten ändern oder entfernen',
    intro:
      'Sehen Sie, wer eine Datei wann und mit welchem Programm erstellt hat. Ändern Sie diese Angaben, oder entfernen Sie alle.',
    howTo: [
      'Ändern Sie Titel, Verfasser, Thema oder Stichwörter, oder wählen Sie „Alles entfernen“.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Was entfernt „Alles entfernen“?',
        answer:
          'Titel, Verfasser, Thema, Stichwörter, Datumsangaben und das Programm, das die Datei erstellt hat. Auch Kamera- und Bearbeitungsdaten, die bei Seiten und Bildern gespeichert sind.',
      },
      {
        question: 'Was wird nicht entfernt?',
        answer:
          'Alles auf den Seiten: Namen im Text, Unterschriften, Kommentare samt Verfasser, Formularfelder, Lesezeichen und Anhänge. Sehen Sie dort nach, bevor Sie die Datei weitergeben.',
        next: {
          text: 'Kommentare, Anhänge und versteckten Text sehen und entfernen: {page}',
          tool: 'inspect',
        },
      },
      {
        question:
          'Warum sehe ich einen anderen Titel, wenn ich mir die PDF-Metadaten in einem anderen Programm anzeigen lasse?',
        answer:
          'Manche Dateien speichern den Titel an zwei Stellen, und nicht jedes Programm liest dieselbe. Nach dem Speichern gibt es nur noch den, den Sie hier sehen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät gelesen und geändert.',
      },
    ],
    goodToKnow: [
      'Die Seiten sehen danach genauso aus.',
      'Der Dateiname ändert sich nicht. Enthält er einen Namen oder ein Datum, benennen Sie die Datei um.',
      'Eine digitale Signatur wird ungültig, und eine PDF/A-Datei verliert ihre Kennzeichnung als PDF/A.',
      'Namen, die auf den Seiten stehen, entfernen Sie mit „PDF schwärzen“.',
      'Leeren Sie ein Feld, um nur diese eine Angabe zu entfernen.',
    ],
  },
  name: 'Metadaten ändern',
  summary: 'Metadaten einer PDF bearbeiten oder entfernen.',
  keywords: [
    'eigenschaften',
    'autor',
    'verfasser',
    'titel',
    'versteckte angaben',
    'pdf metadaten auslesen',
    'pdf metadaten anzeigen',
    'metadaten löschen',
    'datenschutz',
  ],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      what: {
        label: 'Was möchten Sie tun?',
        choices: { edit: 'Metadaten ändern', remove: 'Alles entfernen' },
      },
    },
  },
  variants: {},
};
