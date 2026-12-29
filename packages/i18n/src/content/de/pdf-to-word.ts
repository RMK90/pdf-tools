import type { LocalContent } from '../types.ts';

export const pdfToWord: LocalContent = {
  page: {
    title: 'PDF in Word umwandeln - kostenlos, ohne Anmeldung',
    description:
      'Aus Ihrer PDF wird eine Word-Datei zum Bearbeiten, mit Überschriften, Listen, Tabellen und Bildern. Kostenlos, und nichts wird hochgeladen.',
    h1: 'PDF in Word umwandeln und bearbeiten',
    intro:
      'Wandeln Sie eine PDF in eine Word-Datei (.docx) um, deren Text Sie bearbeiten können. Überschriften, Listen, Tabellen und Bilder kommen mit. Vorher sehen Sie, auf welchen Seiten etwas steht, das Word nicht übernimmt.',
    howTo: [
      'Wählen Sie eine PDF und sehen Sie, was wegfällt.',
      'Klicken Sie auf „In Word umwandeln“.',
      'Vergleichen Sie die genannten Seiten und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Sieht die Word-Datei aus wie meine PDF?',
        answer:
          'Nicht ganz. Sie bekommen Text zum Bearbeiten: Die Schriften ändern sich, und Zeilen und Seiten brechen an anderen Stellen um. Behalten Sie die PDF, wenn das Layout zählt.',
      },
      {
        question: 'Kann ich einen Scan umwandeln?',
        answer:
          'Nicht direkt. Ein Scan ist ein Foto der Seite und enthält keinen Text zum Bearbeiten. Welche Seiten das sind, sehen Sie vorher.',
      },
      {
        question: 'Was wird aus Tabellen?',
        answer:
          'Eine Tabelle mit Linien um ihre Zellen wird eine Word-Tabelle. Andere werden oft zu Zeilen mit Tabulatoren, und Sie sehen, auf welchen Seiten.',
      },
      {
        question: 'Kann ich PDF in Word umwandeln, kostenlos und ohne Anmeldung?',
        answer:
          'Ja, im Browser und ohne Installation. Zum Öffnen brauchen Sie ein Programm, das DOCX-Dateien liest.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät umgewandelt. Ist die Datei geöffnet, geht das auch offline.',
      },
    ],
    goodToKnow: [
      'Kopfzeilen, Fußzeilen und Seitenzahlen fallen weg. Sie können sie in Word neu einfügen.',
      'Links und Kommentare fallen weg. Die Wörter eines Links bleiben.',
      'Diagramme aus Linien fallen weg. Nur ihre Wörter kommen mit.',
      'Öffnet sich Ihre PDF mit einem Passwort, öffnet sich die Word-Datei ohne.',
      'Der Text wird mit der PDF verglichen, seine Reihenfolge nicht. Prüfen Sie Namen, Zahlen und Tabellen selbst.',
    ],
  },
  name: 'PDF in Word',
  summary: 'Macht aus einer PDF eine Word-Datei mit Text zum Bearbeiten.',
  keywords: [
    'pdf in docx',
    'pdf zu word',
    'pdf in word umwandeln kostenlos ohne anmeldung',
    'pdf in word bearbeiten',
    'docx',
    'word',
  ],
  labels: {
    start: 'In Word umwandeln',
    working: 'Umwandlung, Seite für Seite…',
    done: 'Ihre Word-Datei ist fertig',
    options: {},
    says: {
      text: 'Sie bekommen Text zum Bearbeiten. Schriften ändern sich, und Zeilen und Seiten brechen an anderen Stellen um.',
      looking: 'Suche nach dem, was Word nicht übernimmt',
      found: 'Nicht in der Word-Datei',
      nothing: 'Keine Scans, Formularfelder oder unlesbaren Buchstaben gefunden.',
      scans: 'Text in Bildern. Er bleibt ein Bild.',
      forms: 'Formularfelder und was darin eingetragen wurde.',
      unreadable: 'Buchstaben, die die PDF nicht benennt. An ihrer Stelle stehen andere Zeichen.',
      pages: { one: 'Seite {pages}', other: 'Seiten {pages}' },
      onlyScans: 'Diese Seiten sind Bilder. Sie enthalten noch keinen Text zum Bearbeiten.',
      empty: 'Auf diesen Seiten steht kein Text.',
      readFirst:
        'So holen Sie zuerst den Text aus den Bildern. Wählen Sie die Datei dort noch einmal aus:',
      flattenFirst: 'So bleiben die Antworten erhalten. Machen Sie sie zuerst zum Teil der Seite:',
      compared: 'Der Text der Word-Datei wurde Seite für Seite mit der PDF verglichen.',
      same: 'Keine Seite weicht ab.',
      differs: 'Der Text weicht von der PDF ab. Vergleichen Sie diese Seiten.',
      tables: 'Tabellen, die zu Zeilen mit Tabulatoren wurden.',
      shown: 'Die Seite, die Sie hier sehen, stammt aus Ihrer PDF.',
    },
  },
  variants: {},
};
