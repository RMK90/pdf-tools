import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'PDF in Text umwandeln kostenlos online',
    description:
      'Holen Sie den Text aus einer PDF, um ihn zu kopieren oder als TXT-Datei zu speichern. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'PDF in Text umwandeln',
    intro:
      'Kopieren Sie den Text mit einem Klick, oder lassen Sie die PDF in eine Textdatei umwandeln. Sie bekommen die Wörter ohne das Layout. Nichts wird hochgeladen.',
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
        question: 'Kommen Umlaute und ß richtig an?',
        answer:
          'Meistens ja. Manche PDF-Dateien geben nicht an, welcher Buchstabe zu einem Zeichen gehört. Dann sehen Sie eine Meldung, und an der Stelle steht ein Kästchen oder ein Fragezeichen.',
      },
      {
        question: 'Was wird aus Tabellen und Spalten?',
        answer:
          'Spalten folgen aufeinander. Jede Tabellenzeile wird eine Zeile mit Tabulatoren zwischen den Zellen. Einfache Tabellen lassen sich so in eine Tabellenkalkulation einfügen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Der Text wird auf Ihrem Gerät gelesen.',
      },
    ],
    goodToKnow: [
      'Randnotizen und verbundene Zellen können falsch herauskommen. Prüfen Sie Namen, Daten und Beträge.',
      'Zeilen bleiben wie auf der Seite, mit einer Leerzeile zwischen den Seiten.',
      'Die Datei wird als UTF-8 gespeichert. Sehen Sie seltsame Zeichen statt Umlauten, wählen Sie beim Öffnen UTF-8.',
      'Bilder, Schriften und Farben gehören nicht in eine Textdatei. Behalten Sie die PDF für das Layout.',
    ],
  },
  name: 'PDF in Text',
  summary: 'Kopiert den Text einer PDF oder speichert ihn als TXT.',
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
