import type { LocalContent } from '../types.ts';

export const ocr: LocalContent = {
  page: {
    title: 'PDF durchsuchbar machen - OCR online kostenlos',
    description:
      'Gescannte PDF durchsuchbar machen, um Text zu finden und zu kopieren, oder Text aus Bildern holen. Kostenlos und ohne Anmeldung.',
    h1: 'Gescannte PDF durchsuchbar machen',
    intro:
      'Sie erhalten eine Kopie Ihrer PDF, deren Text Sie durchsuchen, markieren und kopieren können. Die Seiten sehen aus wie vorher.',
    howTo: [
      'Wählen Sie eine gescannte PDF, oder Bilder ihrer Seiten.',
      'Das Lesen beginnt automatisch.',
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
          'Nein. Jede Seite bleibt ein Bild, mit unsichtbarem Text darüber zum Suchen und Kopieren. Um Wörter zu ändern, kopieren Sie sie in ein Textprogramm.',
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
        question: 'Wie lang darf eine PDF sein, die ich OCR-fähig machen will?',
        answer:
          'Die Seitenzahl ist nicht begrenzt, auch nicht die Zahl der Dateien pro Tag. Eine Datei darf bis zu 500 MB groß sein. Lange Dateien brauchen Zeit, vor allem auf dem Handy.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät gelesen. Nur die Sprachdaten werden heruntergeladen, bevor Sie eine Datei wählen.',
      },
    ],
    goodToKnow: [
      'Seiten, die schon Text haben, bleiben unverändert.',
      'Aus mehreren Bildern wird eine PDF, mit einer Seite pro Bild.',
      'Eine quer liegende Seite kann nicht gelesen werden. Drehen Sie sie vorher mit „Seiten drehen“.',
      'Sie können jederzeit anhalten und die gelesenen Seiten behalten.',
      'Eine digitale Signatur wird entfernt, denn die Kopie ist nicht mehr die signierte Datei.',
    ],
  },
  name: 'PDF-Texterkennung (OCR)',
  summary: 'Macht eine gescannte PDF durchsuchbar.',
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
      failed: 'Download fehlgeschlagen.',
      retry: 'Erneut versuchen',
      second: 'Zweite Sprache',
      none: 'Keine',
      choice: '{language} ({size})',
      hint: 'Nur für Scans in zwei Sprachen. Andere werden damit etwas schlechter gelesen.',
      digits: 'Die Ziffern ٠ bis ٩ werden oft falsch gelesen. Prüfen Sie jede Zahl.',
      waiting:
        'Die Sprachdaten werden noch heruntergeladen. Danach wird Ihre Datei sofort gelesen.',
      lost: 'Die Sprachdaten wurden nicht heruntergeladen, Ihre Datei ist noch nicht gelesen. Prüfen Sie Ihre Verbindung.',
      firstOnly:
        'Nur die erste Datei wurde hinzugefügt. Sie können mehrere Bilder zusammen wählen, aber nur eine PDF auf einmal.',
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
        one: 'Seite {pages} hatte schon Text und wurde nicht geändert.',
        other: 'Die Seiten {pages} hatten schon Text und wurden nicht geändert.',
      },
      withoutWords: {
        one: 'Auf Seite {pages} wurde kein Text gefunden.',
        other: 'Auf den Seiten {pages} wurde kein Text gefunden.',
      },
      notReached: {
        one: 'Seite {pages} wurde nicht gelesen, weil Sie angehalten haben.',
        other: 'Die Seiten {pages} wurden nicht gelesen, weil Sie angehalten haben.',
      },
      givenUp: {
        one: 'Seite {pages} zu lesen würde zu lange dauern. Sie wurde ausgelassen. Ein Scan mit weniger Flecken kann helfen.',
        other:
          'Die Seiten {pages} zu lesen würde zu lange dauern. Sie wurden ausgelassen. Ein Scan mit weniger Flecken kann helfen.',
      },
      check: 'Prüfen Sie den Text, bevor Sie sich darauf verlassen, vor allem Namen und Zahlen.',
      save: 'Als TXT speichern',
      hasTextTitle: 'Diese Datei hat schon Text',
      hasText:
        'Der Text jeder Seite lässt sich schon durchsuchen und kopieren. Es gab nichts zu lesen.',
      noWordsTitle: 'Kein Text gefunden',
      noWords:
        'Es wurden keine lesbaren Wörter gefunden. Es gibt keine Kopie zum Herunterladen, denn darin wäre nichts neu.',
      otherLetters:
        'Vielleicht sind die Seiten in einer anderen Sprache. Fügen Sie diese als zweite Sprache hinzu und wählen Sie die Datei noch einmal. Es gibt keine Kopie zum Herunterladen, denn darin wäre nichts neu.',
      turned:
        'Eine Seite liegt anscheinend quer oder steht auf dem Kopf. Drehen Sie sie mit „Seiten drehen“ und wählen Sie die Datei noch einmal. Es gibt keine Kopie zum Herunterladen, denn darin wäre nichts neu.',
      addLanguage: 'Sprache hinzufügen',
      refusedTitle: 'Die PDF hat die Prüfung nicht bestanden',
      refused:
        'Die Kopie wäre anders als Ihre Datei gewesen, daher gibt es keinen Download. Ihr Original ist unverändert. Den Text können Sie trotzdem kopieren.',
      refusedAt:
        'Die Kopie hat die Prüfung auf Seite {page} nicht bestanden, daher gibt es keinen Download. Ihr Original ist unverändert. Den Text können Sie trotzdem kopieren.',
    },
  },
  variants: {},
};
