import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'PDF teilen kostenlos online - Seiten trennen',
    description:
      'Eine PDF teilen oder in einzelne Seiten trennen, kostenlos und ohne Anmeldung. Klicken Sie zwischen zwei Seiten, oder geben Sie eine Dateigröße vor.',
    h1: 'PDF teilen',
    intro:
      'Machen Sie aus einer PDF mehrere Dateien, oder speichern Sie jede Seite einzeln. Getrennt wird zwischen beliebigen Seiten, alle paar Seiten, nach Dateigröße oder bei Lesezeichen.',
    howTo: [
      'Klicken Sie zwischen zwei Seiten, oder wählen Sie eine andere Art zu teilen.',
      'Klicken Sie bei Dateien, die Sie nicht brauchen, auf „Weglassen“.',
      'Klicken Sie auf „PDF teilen“. Laden Sie die Dateien einzeln oder als ZIP herunter.',
    ],
    faq: [
      {
        question: 'Wie teile ich eine PDF, die für eine E-Mail zu groß ist?',
        answer:
          'Wählen Sie „Nach Dateigröße“ und geben Sie eine Grenze ein, etwa 10 MB. Jede Datei bekommt der Reihe nach so viele Seiten, wie hineinpassen.',
      },
      {
        question: 'Kann ich einzelne Seiten zu einer Datei zusammenstellen?',
        answer:
          'Ja. Wählen Sie „Seiten für jede Datei wählen“ und klicken Sie die Seiten an, oder tippen Sie 1-3, 8. Dort ändern Sie auch die Reihenfolge der Dateien.',
      },
      {
        question: 'Kann ich nach Kapiteln teilen?',
        answer:
          'Ja, wenn die PDF Lesezeichen hat. „Bei Lesezeichen“ trennt an jedem Lesezeichen der obersten Ebene. Danach können Sie Schnitte hinzufügen oder entfernen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät geteilt. Sobald die Datei geöffnet ist, klappt das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Links und Lesezeichen zu Seiten, die in einer anderen Datei landen, werden entfernt. Kommentare und Formularfelder bleiben bei ihrer Seite.',
      'Beim Auswählen der Seiten fügt Umschalt+Klick einen Bereich hinzu, und Strg+Klick (am Mac Cmd+Klick) beginnt eine neue Datei.',
      'Ist eine einzelne Seite größer als Ihre Grenze, bekommt sie eine eigene Datei. Ist die zu groß, komprimieren Sie die PDF vorher.',
      'Ist die PDF mit einem Passwort geschützt, gilt es auch für jede neue Datei.',
      'Funktioniert gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'PDF teilen',
  summary: 'Eine PDF in mehrere Dateien aufteilen.',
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
