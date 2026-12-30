import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'PDF in Text umwandeln kostenlos online',
    description:
      'Eine PDF in eine Textdatei umwandeln oder den Text daraus kopieren. Einfache Tabellen passen in eine Tabellenkalkulation. Kostenlos, ohne Hochladen.',
    h1: 'PDF in Text umwandeln',
    intro:
      'Kopieren Sie den gesamten Text der Datei, oder speichern Sie ihn als reinen Text. Layout, Bilder und Schriften fallen weg.',
    howTo: [
      'Klicken Sie auf „Text extrahieren“ und prüfen Sie den Anfang.',
      'Kopieren Sie alles, oder laden Sie die TXT-Datei herunter.',
    ],
    faq: [
      {
        question: 'Warum liefert mein Scan keinen Text?',
        answer:
          'Ein Scan ist ein Foto der Seite: Er zeigt Buchstaben, die Datei enthält aber keine. Text in Bildern wird hier nicht erkannt. Sie sehen, welche Seiten keinen Text haben.',
        next: { text: 'So lesen Sie den Text eines Scans: {page}', tool: 'ocr' },
      },
      {
        question: 'Werden Umlaute und ß richtig erkannt?',
        answer:
          'Meistens ja. Manche PDF-Dateien geben nicht an, welcher Buchstabe zu einem Zeichen gehört. Dann sehen Sie einen Hinweis, und an der Stelle steht ein Kästchen oder ein Fragezeichen.',
      },
      {
        question: 'Was wird aus Tabellen und Spalten?',
        answer:
          'Spalten folgen aufeinander. Jede Tabellenzeile wird zu einer Zeile mit Tabulatoren zwischen den Zellen. Einfache Tabellen lassen sich so in eine Tabellenkalkulation einfügen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Der Text wird auf Ihrem Gerät gelesen.',
      },
    ],
    goodToKnow: [
      'Randnotizen und verbundene Zellen können fehlerhaft sein. Prüfen Sie Namen, Daten und Beträge.',
      'Zeilen bleiben wie auf der Seite, mit einer Leerzeile zwischen den Seiten.',
      'Die Datei wird als UTF-8 gespeichert. Sehen Sie seltsame Zeichen statt Umlauten, wählen Sie beim Öffnen UTF-8.',
      'Bilder, Schriften und Farben gehören nicht in eine Textdatei. Behalten Sie die PDF für das Layout.',
    ],
  },
  name: 'PDF in Text',
  summary: 'Text einer PDF kopieren oder als TXT speichern.',
  keywords: [
    'pdf in textdatei umwandeln',
    'pdf in txt',
    'text extrahieren',
    'text kopieren',
    'text auslesen',
    'reiner text',
  ],
  labels: {
    start: 'Text extrahieren',
    working: 'Text wird extrahiert…',
    done: 'Extrahierter Text',
    options: {},
  },
  variants: {},
};
