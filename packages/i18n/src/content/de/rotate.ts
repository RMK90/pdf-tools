import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'PDF drehen und speichern - kostenlos online',
    description:
      'Drehen Sie PDF-Seiten um 90°, 180° oder 270°, eine einzelne oder alle, und speichern Sie sie dauerhaft. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'PDF-Seiten drehen',
    intro:
      'Drehen Sie eine PDF und speichern Sie sie richtig herum, eine Seite oder alle. Die Qualität ändert sich nicht, und nichts wird hochgeladen.',
    howTo: [
      'Klicken Sie bei einer Seite auf den Drehknopf. Mehrere wählen Sie vorher aus.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Bleibt die Drehung in der Datei gespeichert?',
        answer:
          'Ja. Die heruntergeladene PDF-Datei öffnet sich überall richtig herum. Wer in einem Anzeigeprogramm dreht, ändert oft nur die eigene Ansicht.',
      },
      {
        question: 'Leidet beim Drehen die Qualität?',
        answer:
          'Nein. Nur die Richtung der Seite wird geändert. Text und Bilder bleiben genau, wie sie waren.',
      },
      {
        question: 'Kann ich einen schiefen Scan gerade rücken?',
        answer:
          'Nein. Seiten drehen sich nur in Schritten von 90°. Eine Seite, die um ein paar Grad schief liegt, bleibt schief.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät gedreht. Ist die Datei einmal offen, geht das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Ist keine Seite ausgewählt, drehen „Links drehen“ und „Rechts drehen“ die ganze Datei.',
      'Braucht die PDF ein Passwort, behält es die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Geht gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
      'Seiten behalten ihre Größe. Eine gedrehte PDF druckt also auf dasselbe Papier.',
    ],
  },
  name: 'Seiten drehen',
  summary: 'Dreht eine Seite oder die ganze PDF und speichert sie.',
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
