import type { LocalContent, Question } from '../types.ts';

/** Answers that are true with the layout and without it. */
const scanned: Question = {
  question: 'Kann ich einen Scan umwandeln?',
  answer:
    'Nicht direkt. Ein Scan ist ein Foto der Seite und enthält keinen Text zum Bearbeiten. Welche Seiten das sind, sehen Sie vorher.',
  next: { text: 'Ist Ihre PDF ein Scan, nehmen Sie {page}.', tool: 'pdf-to-word/scan' },
};
const further: Question = {
  question: 'Kann ich PDF in Word umwandeln, kostenlos und ohne Anmeldung?',
  answer:
    'Ja, im Browser und ohne Installation. Zum Öffnen brauchen Sie ein Programm, das DOCX-Dateien liest.',
};
const last: Question = {
  question: 'Wird meine Datei hochgeladen?',
  answer:
    'Nein. Sie wird auf Ihrem Gerät umgewandelt. Ist die Datei geöffnet, geht das auch offline.',
};
const limits = [
  'Links und Kommentare fallen weg. Die Wörter eines Links bleiben.',
  'Diagramme aus Linien fallen weg. Nur ihre Wörter kommen mit.',
  'Öffnet sich Ihre PDF mit einem Passwort, öffnet sich die Word-Datei ohne.',
  'Der Text wird mit der PDF verglichen, seine Reihenfolge nicht. Prüfen Sie Namen, Zahlen und Tabellen selbst.',
];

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
      scanned,
      {
        question: 'Was wird aus Tabellen?',
        answer:
          'Eine Tabelle mit Linien um ihre Zellen wird eine Word-Tabelle. Andere werden oft zu Zeilen mit Tabulatoren, und Sie sehen, auf welchen Seiten.',
      },
      further,
      last,
    ],
    goodToKnow: [
      'Kopfzeilen, Fußzeilen und Seitenzahlen fallen weg. Sie können sie in Word neu einfügen.',
      ...limits,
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
      flattenFirst: 'So bleiben die Antworten erhalten. Machen Sie sie zuerst zum Teil der Seite:',
      compared: 'Der Text der Word-Datei wurde Seite für Seite mit der PDF verglichen.',
      same: 'Keine Seite weicht ab.',
      sameBut: 'Abgesehen von dem, was unten steht, weicht keine Seite ab.',
      headers:
        'Zeilen, die sich oben oder unten auf den Seiten wiederholen, etwa Kopfzeilen und Seitenzahlen.',
      margins: 'Schräger oder senkrechter Text, etwa ein Wasserzeichen oder eine Notiz am Rand.',
      differs: 'Der Text weicht von der PDF ab. Vergleichen Sie diese Seiten.',
      tables: 'Tabellen, die zu Zeilen mit Tabulatoren wurden.',
      shown: 'Die Seite, die Sie hier sehen, stammt aus Ihrer PDF.',
    },
    more: {
      option: 'result',
      options: {
        result: {
          label: 'In der Word-Datei',
          choices: { layout: 'Layout behalten', text: 'Nur Text' },
          hints: {
            layout:
              'Schriften, Tabellen, Bilder, Kopf- und Fußzeilen bleiben an ihrem Platz. Alles lässt sich bearbeiten.',
            text: 'Fließtext mit Überschriften, Listen und Tabellen, leichter umzuschreiben. Zeilen und Seiten brechen an anderen Stellen um.',
          },
        },
      },
      says: {
        layout:
          'Schriften, die Ihr Computer nicht hat, werden ersetzt, und lange Änderungen schieben alles Folgende nach unten.',
      },
      page: {
        description:
          'Aus Ihrer PDF wird eine Word-Datei zum Bearbeiten, und das Layout bleibt: Tabellen, Bilder, Kopf- und Fußzeilen. Kostenlos, ohne Hochladen.',
        intro:
          'Wandeln Sie eine PDF in eine Word-Datei (.docx) um. Behalten Sie das Layout mit Tabellen, Bildern, Kopf- und Fußzeilen, oder nehmen Sie nur den Text. Vorher sehen Sie, was Word nicht übernimmt.',
        howTo: [
          'Wählen Sie eine PDF und sehen Sie, was wegfällt.',
          'Behalten Sie das Layout oder nur den Text. Klicken Sie auf „In Word umwandeln“.',
          'Vergleichen Sie die genannten Seiten und laden Sie die Datei herunter.',
        ],
        faq: [
          {
            question: 'Sieht die Word-Datei aus wie meine PDF?',
            answer:
              'Bei Briefen und Berichten sehr ähnlich. Formulare, Zeitschriften und volle Seiten weichen stärker ab und brauchen manchmal Nacharbeit. Schriften, die Ihr Computer nicht hat, werden ersetzt.',
          },
          {
            question: 'Wann ist „Nur Text“ besser?',
            answer:
              'Wenn Sie den Text umschreiben oder woanders einfügen möchten. Überschriften, Listen, Tabellen und Bilder kommen mit, aber Zeilen und Seiten brechen an anderen Stellen um.',
          },
          scanned,
          further,
          last,
        ],
        goodToKnow: [
          'Bei „Nur Text“ fallen Kopfzeilen, Fußzeilen und Seitenzahlen weg, und Sie sehen, auf welchen Seiten.',
          ...limits,
        ],
      },
    },
    scans: {
      pages: 'Für Scans',
      choice: 'Meine PDF ist ein Scan',
      choiceHint: 'Vor der Dateiauswahl ankreuzen, damit der Text in den Bildern gelesen wird.',
      text: 'Die Wörter werden aus den Bildern gelesen. Die Bilder selbst fallen weg.',
      willRead: 'Bilder. Ihr Text wird gelesen.',
      tickFirst:
        'Für ihren Text setzen Sie das Häkchen bei „Meine PDF ist ein Scan“ und wählen die Datei noch einmal.',
      again: 'Datei noch einmal wählen',
      ifStopped: 'Wenn Sie anhalten, bleiben die ungelesenen Seiten Bilder.',
      read: 'Aus Bildern gelesen. Prüfen Sie alle Namen und Zahlen.',
      unread: 'Schwer zu lesen. Vom Text kann viel fehlen.',
      notReached: 'Nicht gelesen, weil Sie angehalten haben. Sie bleiben Bilder.',
      withoutWords: 'Hier wurden keine Wörter gefunden. Ein Bild bleibt ein Bild.',
      compared:
        'Der Text der Word-Datei wurde mit Ihrer PDF verglichen und mit dem, was aus ihren Bildern gelesen wurde.',
      noWords: 'In den Bildern wurden keine Wörter gefunden. Es gibt also nichts zu bearbeiten.',
    },
  },
  variants: {
    scan: {
      title: 'Gescannte PDF in Word umwandeln - kostenlos mit OCR',
      description:
        'Aus einer gescannten PDF wird eine Word-Datei zum Bearbeiten. Die Wörter werden aus den Bildern gelesen, in sieben Sprachen. Ohne Hochladen.',
      h1: 'Gescannte PDF in Word umwandeln',
      intro:
        'Machen Sie aus einer gescannten PDF eine Word-Datei (.docx). Die OCR liest die Wörter aus den Bildern, und daraus wird Text zum Bearbeiten, mit Absätzen, Überschriften und Listen. Ein anderes Werkzeug brauchen Sie vorher nicht.',
      howTo: [
        'Warten Sie, bis die Sprache bereit ist, und wählen Sie Ihren Scan.',
        'Klicken Sie auf „In Word umwandeln“.',
        'Prüfen Sie Namen und Zahlen und laden Sie die Datei herunter.',
      ],
      faq: [
        {
          question: 'Was geht von einem Scan verloren?',
          answer:
            'Fotos, Logos, Stempel, Unterschriften und Handschrift: Nur gedruckte Wörter kommen mit. Alte oder unscharfe Schrift wird schlecht gelesen. Prüfen Sie deshalb Namen und Zahlen.',
        },
        {
          question: 'Bleiben Tabellen Tabellen?',
          answer:
            'Manchmal. Eine Tabelle mit klaren Spalten kann eine Word-Tabelle werden. Andere werden zu Zeilen mit Tabulatoren, und Sie sehen, auf welchen Seiten.',
        },
        {
          question: 'Und wenn nur einige Seiten gescannt sind?',
          answer:
            'Nur diese werden gelesen. Die anderen behalten ihren Text und ihre Bilder, und das Ergebnis nennt die gelesenen Seiten.',
        },
        {
          question: 'Kann ein Scan in zwei Sprachen gelesen werden?',
          answer:
            'Ja. Wählen Sie die zweite vor der Datei. Es gibt Deutsch, Englisch, Arabisch, Spanisch, Portugiesisch, Französisch und Italienisch.',
        },
        {
          question: 'Wird mein Scan hochgeladen?',
          answer:
            'Nein. Er wird auf Ihrem Gerät gelesen und umgewandelt. Geladen wird nur die Sprache, und zwar vor der Dateiauswahl.',
        },
      ],
      goodToKnow: [
        'Seiten, die schlecht zu lesen waren, werden genannt. So wissen Sie, wo Sie zuerst nachsehen.',
        'Halten Sie zwischendurch an, stehen die gelesenen Seiten als Text in Word und die übrigen als Bilder.',
        'Eine Seite, die auf der Seite liegt, wird nicht gelesen. Drehen Sie sie vorher mit „Seiten drehen“.',
        'Vokalzeichen im Arabischen werden nicht gelesen.',
        'Kopfzeilen, Fußzeilen und Seitenzahlen fallen weg.',
      ],
      details: {
        heading: 'Was aus einer gescannten Seite wird',
        note: 'Ausprobiert an Seiten öffentlicher Dokumente, die wir in Bilder verwandelt haben, auf Englisch, Spanisch und Arabisch.',
        items: [
          {
            name: 'Briefe und Berichte',
            text: 'Die Zeilen werden wieder zu Absätzen. Nur Zeilen in deutlich größerer Schrift werden Überschriften, bei schlechten Scans bleiben sie oft Text. Fett und kursiv gehen verloren.',
          },
          {
            name: 'Zwei Spalten',
            text: 'Jede Spalte wird von oben nach unten gelesen, im Arabischen zuerst die rechte. Auch die Word-Datei hat dann zwei Spalten.',
          },
          {
            name: 'Listen',
            text: 'Zahlen und Punkte vor den Zeilen ergeben in Word eine Liste. Wurde eine Zahl falsch gelesen, bleibt die Zeile ein gewöhnlicher Absatz.',
          },
        ],
        next: {
          text: 'Können Sie die Wörter in Ihrer PDF markieren? Dann muss nichts gelesen werden, und {page} ist schneller.',
        },
      },
      keywords: [
        'gescannte pdf in word umwandeln',
        'pdf scan in word',
        'ocr pdf in word',
        'scan in word umwandeln',
        'bild pdf in word',
      ],
    },
  },
};
