import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'PDF teilen kostenlos online - Seiten trennen',
    description:
      'Teilen Sie eine PDF in mehrere Dateien oder einzelne Seiten: Klicken Sie zwischen zwei Seiten, oder geben Sie eine Größe vor. Kostenlos, ohne Anmeldung.',
    h1: 'PDF teilen',
    intro:
      'Hier können Sie eine PDF ohne Anmeldung trennen: Ein Klick zwischen zwei Seiten schneidet dort. Oder teilen Sie alle paar Seiten, nach Dateigröße oder bei Lesezeichen. Nichts wird hochgeladen.',
    howTo: [
      'Klicken Sie zwischen zwei Seiten, oder wählen Sie eine andere Art zu teilen.',
      'Klicken Sie bei Dateien, die Sie nicht brauchen, auf „Weglassen“.',
      'Klicken Sie auf „PDF teilen“. Laden Sie die Dateien einzeln oder als ZIP herunter.',
    ],
    faq: [
      {
        question: 'Wie teile ich eine PDF, die für eine E-Mail zu groß ist?',
        answer:
          'Wählen Sie „Nach Dateigröße“ und geben Sie eine Grenze ein, etwa 10 MB. In jede Datei kommen der Reihe nach so viele Seiten, wie passen.',
      },
      {
        question: 'Kann ich verstreute Seiten in eine Datei legen?',
        answer:
          'Ja. Wählen Sie „Seiten für jede Datei wählen“ und klicken Sie die Seiten an, oder tippen Sie 1-3, 8. Dort ändern Sie auch die Reihenfolge der Dateien.',
      },
      {
        question: 'Kann ich nach Kapiteln teilen?',
        answer:
          'Ja, wenn die PDF Lesezeichen hat. „Bei Lesezeichen“ schneidet an jedem der obersten Ebene, und danach können Sie Schnitte ergänzen oder entfernen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät geteilt, und ist sie einmal offen, geht das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Links und Lesezeichen zu Seiten, die in einer anderen Datei landen, werden entfernt. Kommentare und Formularfelder bleiben bei ihrer Seite.',
      'Beim Wählen der Seiten nimmt Umschalt+Klick einen Bereich auf, und Strg+Klick (am Mac Cmd+Klick) beginnt eine neue Datei.',
      'Ist eine einzelne Seite größer als Ihre Grenze, bekommt sie eine eigene Datei. Komprimieren Sie die PDF in dem Fall vorher.',
      'Braucht die PDF ein Passwort, behält es jede neue Datei.',
      'Geht gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'PDF teilen',
  summary: 'Zerlegt eine PDF in mehrere Dateien oder einzelne Seiten.',
  keywords: [
    'trennen',
    'pdf trennen',
    'pdf trennen ohne anmeldung',
    'zerlegen',
    'aufteilen',
    'zerschneiden',
    'mehrere dateien',
    'kapitel',
    'nach größe',
    'einzelne seiten',
    'splitten',
  ],
  labels: {
    start: 'PDF teilen',
    working: 'Wird geteilt…',
    done: 'Ihre PDF-Dateien sind fertig',
    options: {},
  },
  variants: {},
};
