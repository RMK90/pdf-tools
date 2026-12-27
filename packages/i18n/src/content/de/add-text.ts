import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Text in PDF einfügen kostenlos online',
    description:
      'Fügen Sie Text in eine PDF ein: an beliebiger Stelle klicken und schreiben, auch Häkchen und Datum. Kostenlos, ohne Anmeldung, nichts wird hochgeladen.',
    h1: 'Text in eine PDF einfügen',
    intro:
      'Hier können Sie einer PDF Text hinzufügen: Klicken Sie dorthin, wo Sie schreiben möchten. So füllen Sie auch Formulare ohne Felder aus. Vorhandener Text lässt sich nicht ändern.',
    howTo: [
      'Wählen Sie Text, ein Zeichen oder das Datum und klicken Sie auf die Seite.',
      'Schreiben Sie. Ziehen verschiebt den Text, Größe und Farbe sind einstellbar.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Kann ich vorhandenen Text ändern?',
        answer:
          'Nein, nur neuen einfügen. Um ein Wort zu berichtigen, ändern Sie es im Ausgangsdokument und exportieren Sie eine neue PDF-Datei.',
      },
      {
        question: 'Löscht der weiße Hintergrund, was darunter steht?',
        answer:
          'Nein, er verdeckt es nur. Der Text darunter lässt sich weiter kopieren, für private Angaben ist das also nichts. „PDF schwärzen“ entfernt sie.',
      },
      {
        question: 'Wie fülle ich ein Formular ohne Felder aus?',
        answer:
          'Klicken Sie auf eine Linie und schreiben Sie Ihre Antwort. Für Kästchen gibt es Häkchen und Kreuz. Hat das Formular echte Felder, geht es mit „PDF-Formular ausfüllen“ schneller.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Ihr Text wird auf Ihrem Gerät eingefügt. Schließen Sie die Seite, ist er weg, speichern Sie also vorher.',
      },
    ],
    goodToKnow: [
      'Lateinische und arabische Schrift können in einer Zeile stehen, mit Ziffern wie 123 oder ١٢٣. Es gibt Fett, aber kein Kursiv.',
      'Der neue Text lässt sich markieren und durchsuchen. Manche Programme kopieren arabische Zeilen mit Zahlen oder Leerzeichen an falscher Stelle.',
      'Höchstens 500 Elemente je Datei und 1.000 Zeichen je Textfeld.',
    ],
  },
  name: 'Text einfügen',
  summary: 'Text, Häkchen und Datum an jeder Stelle einer PDF.',
  keywords: [
    'pdf text hinzufügen',
    'schreiben',
    'in pdf schreiben',
    'beschriften',
    'textfeld',
    'häkchen',
    'ankreuzen',
    'datum',
    'einfuegen',
  ],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
