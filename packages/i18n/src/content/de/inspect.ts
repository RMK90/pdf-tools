import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: 'PDF-Metadaten auslesen online - versteckte Daten entfernen',
    description:
      'Versteckte Daten einer PDF finden und entfernen: Metadaten, Kommentare, unsichtbaren Text, Anhänge und Skripte. Kostenlos und ohne Hochladen.',
    h1: 'Versteckte Daten in einer PDF finden und entfernen',
    intro:
      'Sehen Sie, was eine PDF außer ihren Seiten enthält: Metadaten, Kommentare, versteckten Text, Anhänge und Skripte. Speichern Sie dann eine Kopie ohne sie.',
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
          text: 'So löschen Sie Wörter endgültig, statt sie nur zu verdecken: {page}',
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
        answer: 'Dieses Tool lässt sichtbare Wörter unverändert.',
        next: { text: 'So entfernen Sie sie endgültig: {page}', tool: 'redact' },
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Auch wenn Sie sich PDF-Metadaten anzeigen lassen, wird die Datei nur auf Ihrem Gerät gelesen. Der Bericht bleibt ebenfalls dort.',
      },
    ],
    goodToKnow: [
      'Versteckter Text kann weiß oder verdeckt sein, außerhalb der Seite liegen oder auf einer ausgeblendeten Ebene. Klicken Sie auf die Wörter, um die Stelle zu sehen.',
      'Die Seiten sehen danach gleich aus, außer wo Kommentare, Antworten oder blasser Text entfernt wurden. Würde sich sonst etwas ändern, bekommen Sie keine Datei.',
      'Lesezeichen und Screenreader-Tags bleiben. Sie können Wörter von den Seiten wiederholen.',
      'Weblinks, Antworten in Formularen und der durchsuchbare Text von Scans bleiben, sofern Sie sie nicht auswählen.',
      'Eine digitale Signatur wird immer entfernt, denn die Kopie ist nicht mehr die signierte Datei.',
    ],
  },
  name: 'Versteckte Daten finden',
  summary: 'Versteckte Daten in einer PDF finden und entfernen.',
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
