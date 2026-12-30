import type { LocalContent } from '../types.ts';

export const ocr: LocalContent = {
  page: {
    title: 'PDF durchsuchbar machen - OCR online kostenlos',
    description:
      'Aus einem Scan wird eine PDF, die Sie durchsuchen und aus der Sie kopieren können. Auch Bilder werden zu Text. Kostenlos und ohne Anmeldung.',
    h1: 'Gescannte PDF durchsuchbar machen',
    intro:
      'Hier können Sie eine gescannte PDF OCR-fähig machen: Sie durchsuchen und kopieren ihren Text, und die Seiten sehen aus wie vorher. Den Text gibt es auch allein, und aus einem Bild wird ebenfalls Text. Nichts wird hochgeladen.',
    howTo: [
      'Wählen Sie eine gescannte PDF, oder Bilder ihrer Seiten.',
      'Warten Sie. Das Lesen beginnt von selbst.',
      'Laden Sie die PDF herunter, oder kopieren Sie den Text.',
    ],
    faq: [
      {
        question: 'Was kann nicht gelesen werden?',
        answer:
          'Handschrift, alte Drucke und schlechte Fotos: dunkle, unscharfe oder schiefe. Arabisch mit allen Vokalzeichen wird schlechter gelesen, und die Zeichen sind oft falsch. Prüfen Sie Namen und Zahlen immer.',
      },
      {
        question: 'Kann ich den Scan danach bearbeiten?',
        answer:
          'Nein. Die Seite bleibt ein Bild, mit unsichtbarem Text darüber zum Suchen und Kopieren. Um Wörter zu ändern, kopieren Sie sie in ein Textprogramm.',
        next: {
          text: 'Um den Text in Word zu bearbeiten, nehmen Sie {page}.',
          tool: 'pdf-to-word/scan',
        },
      },
      {
        question: 'Welche Sprachen werden gelesen?',
        answer:
          'Deutsch, Englisch, Arabisch, Spanisch, Portugiesisch, Französisch und Italienisch. Enthalten Ihre Seiten zwei davon, wählen Sie die zweite vor der Datei.',
      },
      {
        question: 'Gibt es eine Grenze für Seiten?',
        answer:
          'Nein, auch nicht für Dateien am Tag. Eine Datei kann bis zu 500 MB haben. Lange Dateien brauchen Zeit, vor allem auf dem Handy.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät gelesen. Nur die Sprache wird geladen, bevor Sie eine Datei wählen.',
      },
    ],
    goodToKnow: [
      'Seiten, die schon Text haben, bleiben wie sie sind.',
      'Mehrere Bilder werden eine PDF, mit einer Seite für jedes.',
      'Eine Seite, die auf der Seite liegt, wird nicht gelesen. Drehen Sie sie vorher mit „Seiten drehen“.',
      'Sie können jederzeit anhalten und die gelesenen Seiten behalten.',
      'Eine digitale Signatur wird entfernt, denn die Kopie ist nicht mehr die signierte Datei.',
    ],
  },
  name: 'Durchsuchbare PDF',
  summary: 'Liest den Text von Scans, zum Suchen und Kopieren.',
  keywords: [
    'ocr',
    'pdf ocr online kostenlos',
    'pdf ocr fähig machen',
    'scan in text',
    'bild in text',
    'texterkennung',
    'scanner',
  ],
  labels: {
    start: 'Text lesen',
    working: 'Text wird gelesen…',
    done: 'Ihre durchsuchbare PDF',
    options: {},
    says: {
      language: 'Sprache des Scans: {language} ({size})',
      languageWith:
        'Sprache des Scans: {language} ({size}), mit {helper} ({helperSize}) für Zahlen und lateinische Buchstaben',
      loading: 'Wird geladen…',
      ready: 'Bereit',
      failed: 'Nicht geladen.',
      retry: 'Erneut versuchen',
      second: 'Zweite Sprache',
      none: 'Keine',
      choice: '{language} ({size})',
      hint: 'Nur für Scans in zwei Sprachen. Andere werden damit etwas schlechter gelesen.',
      digits: 'Die Ziffern ٠ bis ٩ werden oft falsch gelesen. Prüfen Sie jede Zahl.',
      waiting: 'Die Sprache wird noch geladen. Ihre Datei wird gelesen, sobald sie da ist.',
      lost: 'Die Sprache wurde nicht geladen, Ihre Datei ist noch nicht gelesen. Prüfen Sie Ihre Verbindung.',
      firstOnly:
        'Nur die erste Datei wurde genommen. Mehrere Bilder gehen zusammen, PDF-Dateien nur einzeln.',
      read: '{done} von {total} Seiten gelesen',
      stop: 'Anhalten und diese Seiten behalten',
      added: {
        one: 'Den Text von {count} Seite können Sie jetzt durchsuchen und kopieren.',
        other: 'Den Text von {count} Seiten können Sie jetzt durchsuchen und kopieren.',
      },
      unread: {
        one: 'Seite {pages} war schwer zu lesen. Dort kann viel fehlen.',
        other: 'Die Seiten {pages} waren schwer zu lesen. Dort kann viel fehlen.',
      },
      hadText: {
        one: 'Seite {pages} hatte schon Text und blieb, wie sie war.',
        other: 'Die Seiten {pages} hatten schon Text und blieben, wie sie waren.',
      },
      withoutWords: {
        one: 'Auf Seite {pages} wurde kein Text gefunden.',
        other: 'Auf den Seiten {pages} wurde kein Text gefunden.',
      },
      notReached: {
        one: 'Seite {pages} wurde nicht gelesen, weil Sie angehalten haben.',
        other: 'Die Seiten {pages} wurden nicht gelesen, weil Sie angehalten haben.',
      },
      check: 'Prüfen Sie den Text, bevor Sie sich darauf verlassen, vor allem Namen und Zahlen.',
      save: 'Als TXT speichern',
      hasTextTitle: 'Diese Datei hat schon Text',
      hasText:
        'Jede Seite hat Text, den Sie durchsuchen und kopieren können. Es gab nichts zu lesen.',
      noWordsTitle: 'Kein Text gefunden',
      noWords:
        'Es wurden keine lesbaren Wörter gefunden. Es gibt keine Kopie, denn darin wäre nichts neu.',
      otherLetters:
        'Vielleicht sind die Seiten in einer anderen Sprache. Fügen Sie diese als zweite Sprache hinzu und wählen Sie die Datei noch einmal. Es gibt keine Kopie, denn darin wäre nichts neu.',
      turned:
        'Eine Seite liegt anscheinend auf der Seite oder steht auf dem Kopf. Drehen Sie sie mit „Seiten drehen“ und wählen Sie die Datei noch einmal. Es gibt keine Kopie, denn darin wäre nichts neu.',
      addLanguage: 'Sprache hinzufügen',
      refusedTitle: 'Die PDF hat die Prüfung nicht bestanden',
      refused:
        'Die Kopie wäre nicht wie Ihre Datei gewesen, daher erhalten Sie sie nicht. Ihr Original ist unverändert. Den Text können Sie trotzdem mitnehmen.',
      refusedAt:
        'Die Kopie ist an Seite {page} gescheitert, daher erhalten Sie sie nicht. Ihr Original ist unverändert. Den Text können Sie trotzdem mitnehmen.',
    },
  },
  variants: {},
};
