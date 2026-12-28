import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: 'PDF-Metadaten auslesen online - versteckte Daten entfernen',
    description:
      'Sehen Sie, was eine PDF enthält und nicht zeigt: Metadaten, Kommentare, versteckten Text, Anhänge und Skripte. Speichern Sie eine Kopie ohne sie.',
    h1: 'Versteckte Daten in einer PDF finden und entfernen',
    intro:
      'Lesen Sie PDF-Metadaten aus, und sehen Sie auch Kommentare, versteckten Text, Anhänge und Skripte. Danach speichern Sie eine Kopie ohne sie. Alles bleibt auf Ihrem Gerät.',
    howTo: [
      'Wählen Sie eine PDF, und lesen Sie den Bericht.',
      'Entfernen Sie Häkchen bei allem, was bleiben soll. Klicken Sie auf „Bereinigte Kopie speichern“.',
    ],
    faq: [
      {
        question: 'Stehen die Wörter unter einem schwarzen Balken noch in der Datei?',
        answer:
          'Das können Sie hier prüfen. Enthält die Datei noch Wörter unter einem Balken oder Bild, nennt der Bericht sie. Wörter in Bildern und nur teilweise verdeckte Wörter findet er nicht.',
        next: {
          text: 'So schwärzen Sie Wörter, damit sie wirklich weg sind: {page}',
          tool: 'redact',
        },
      },
      {
        question: 'Was lässt sich nicht finden?',
        answer:
          'Wörter in Bildern, der Inhalt von Anhängen, nur teilweise verdeckte Wörter und Bilder unter einem Balken. Der Bericht nennt, wonach gesucht wurde. Anderes kann trotzdem da sein.',
      },
      {
        question: 'Kann ich eine PDF hier auf Viren prüfen?',
        answer:
          'Nein, das ist keine Virenprüfung. Sie sehen, was eine Datei enthält und tun kann, etwa Skripte und Links, aber nicht, ob sie Schaden anrichten. Nichts verlässt Ihr Gerät.',
      },
      {
        question: 'Wie entferne ich Namen, die alle sehen können?',
        answer: 'Sichtbare Wörter lässt dieses Werkzeug stehen.',
        next: { text: 'So entfernen Sie sie endgültig: {page}', tool: 'redact' },
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät gelesen, und auch der Bericht bleibt dort.',
      },
    ],
    goodToKnow: [
      'Wer sich PDF-Metadaten anzeigen lässt, sieht noch keinen versteckten Text. Er kann weiß sein, verdeckt, außerhalb der Seite oder auf einer ausgeblendeten Ebene.',
      'Die Seiten sehen danach gleich aus, außer wo Kommentare, Antworten oder blasser Text weg sind. Würde sich sonst etwas ändern, bekommen Sie keine Datei.',
      'Lesezeichen und Angaben für Screenreader bleiben. Sie können Wörter der Seiten wiederholen.',
      'Weblinks, Antworten in Formularen und der durchsuchbare Text von Scans bleiben, wenn Sie sie nicht ankreuzen.',
      'Eine digitale Signatur wird immer entfernt, denn die Kopie ist nicht mehr die signierte Datei.',
    ],
  },
  name: 'Versteckte Daten finden',
  summary: 'Zeigt, was eine PDF außer ihren Seiten enthält, und entfernt es.',
  keywords: [
    'pdf metadaten auslesen',
    'pdf metadaten anzeigen',
    'versteckte daten',
    'versteckter text',
    'ebenen',
    'kommentare',
    'anhänge',
    'bereinigen',
    'untersuchen',
  ],
  labels: {
    start: 'Bereinigte Kopie speichern',
    working: 'Wird entfernt und geprüft…',
    done: 'Ihre Kopie ist fertig',
    options: {
      'covered-text': { label: 'Text unter einem Balken oder Bild' },
      'hidden-text': { label: 'Versteckter Text' },
      'scan-text': { label: 'Durchsuchbarer Text von Scans' },
      'hidden-layers': { label: 'Ausgeblendete Ebenen' },
      comments: { label: 'Kommentare' },
      properties: { label: 'Eigenschaften' },
      attachments: { label: 'Anhänge' },
      scripts: { label: 'Skripte' },
      launch: { label: 'Andere Programme starten' },
      submit: { label: 'Formulardaten senden' },
      'web-links': { label: 'Weblinks' },
      thumbnails: { label: 'Miniaturbilder' },
      'private-notes': { label: 'Von Programmen hinterlassene Daten' },
      answers: { label: 'Antworten in Formularfeldern' },
      'faint-text': { label: 'Sehr blasser Text' },
      'tiny-text': { label: 'Sehr kleiner Text' },
    },
  },
  variants: {},
};
