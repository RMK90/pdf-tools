import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Text in PDF einfügen kostenlos online',
    description:
      'Fügen Sie Text in eine PDF ein: an beliebiger Stelle klicken und schreiben, auch Häkchen und Datum. Kostenlos, ohne Anmeldung, nichts wird hochgeladen.',
    h1: 'Text in eine PDF einfügen',
    intro:
      'Klicken Sie an die Stelle, an der Sie schreiben möchten, und ergänzen Sie Häkchen, Kreuze oder das Datum. Text, der schon in der Datei steht, lässt sich nicht bearbeiten.',
    howTo: [
      'Wählen Sie Text, ein Zeichen oder das Datum und klicken Sie auf die Seite.',
      'Tippen Sie den Text, ziehen Sie ihn zurecht und wählen Sie Größe und Farbe.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Kann ich vorhandenen Text bearbeiten?',
        answer:
          'Nein, Sie können der PDF hier nur neuen Text hinzufügen. Um ein Wort zu korrigieren, ändern Sie es im Originaldokument und exportieren Sie eine neue PDF.',
      },
      {
        question: 'Löscht der weiße Hintergrund, was darunter steht?',
        answer:
          'Nein, er verdeckt es nur. Der Text darunter lässt sich weiterhin kopieren. Private Angaben entfernen Sie deshalb mit „PDF schwärzen“.',
      },
      {
        question: 'Wie fülle ich ein Formular ohne Felder aus?',
        answer:
          'Klicken Sie auf eine Linie und schreiben Sie Ihre Antwort. Für Kästchen gibt es Häkchen und Kreuz. Hat das Formular echte Felder, geht es mit „PDF-Formular ausfüllen“ schneller.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Ihr Text wird auf Ihrem Gerät eingefügt. Er ist weg, sobald Sie die Seite schließen. Speichern Sie also vorher.',
      },
    ],
    goodToKnow: [
      'Es gibt Fett, aber kein Kursiv. Umlaute, ß und Akzente funktionieren.',
      'Der neue Text lässt sich markieren und durchsuchen.',
      'Höchstens 500 Elemente je Datei und 1.000 Zeichen je Textfeld.',
    ],
  },
  name: 'Text einfügen',
  summary: 'Text, Häkchen und Datum in eine PDF einfügen.',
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
