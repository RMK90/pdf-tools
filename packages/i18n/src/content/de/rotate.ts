import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'PDF drehen und speichern - kostenlos online',
    description:
      'Drehen Sie PDF-Seiten um 90°, 180° oder 270°, eine einzelne oder alle, und speichern Sie die PDF. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'PDF-Seiten drehen',
    intro:
      'Drehen Sie eine Seite oder die ganze Datei richtig herum, und speichern Sie sie so. Die Qualität bleibt gleich.',
    howTo: [
      'Klicken Sie bei einer Seite auf das Drehsymbol. Mehrere wählen Sie vorher aus.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wird die Drehung in der Datei gespeichert?',
        answer:
          'Ja. Die heruntergeladene PDF-Datei öffnet sich überall richtig herum. Wer in einem Anzeigeprogramm dreht, ändert oft nur die Ansicht am eigenen Bildschirm.',
      },
      {
        question: 'Leidet beim Drehen die Qualität?',
        answer:
          'Nein. Nur die Ausrichtung der Seite ändert sich. Text und Bilder bleiben genau, wie sie waren.',
      },
      {
        question: 'Kann ich einen schiefen Scan begradigen?',
        answer:
          'Nein. Gedreht wird nur in Schritten von 90°. Eine Seite, die ein paar Grad schief ist, bleibt schief.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät gedreht. Sobald die Datei geöffnet ist, klappt das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Ist keine Seite ausgewählt, drehen „Links drehen“ und „Rechts drehen“ die ganze Datei.',
      'Ist die PDF mit einem Passwort geschützt, gilt es auch für die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Funktioniert gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
      'Seiten behalten ihre Größe. Eine gedrehte PDF passt also beim Drucken auf dasselbe Papier.',
    ],
  },
  name: 'Seiten drehen',
  summary: 'Seiten drehen und die PDF speichern.',
  keywords: [
    'pdf drehen und speichern',
    'kopfüber',
    'quer',
    'querformat',
    'hochformat',
    'ausrichtung',
    'rotieren',
  ],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
