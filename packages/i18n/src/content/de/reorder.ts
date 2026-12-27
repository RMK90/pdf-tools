import type { LocalContent } from '../types.ts';

export const reorder: LocalContent = {
  page: {
    title: 'PDF-Seiten sortieren kostenlos online - neu anordnen',
    description:
      'Sortieren Sie die Seiten einer PDF durch Ziehen, und drehen oder löschen Sie sie gleich mit. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'PDF-Seiten sortieren',
    intro:
      'PDF-Seiten neu anordnen: Ziehen Sie jede Seite an ihren Platz. Drehen und löschen können Sie hier auch, alles in einem Schritt. Nichts wird hochgeladen.',
    howTo: [
      'Ziehen Sie die Seiten an ihren Platz. Am Smartphone halten Sie sie erst gedrückt.',
      'Drehen oder löschen Sie Seiten, wenn nötig.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie verschiebe ich mehrere Seiten auf einmal?',
        answer:
          'Wählen Sie sie aus und ziehen Sie eine davon: Die anderen folgen. Am Computer wählt Umschalt+Klick einen Bereich, Strg+Klick (am Mac Cmd+Klick) einzelne Seiten.',
      },
      {
        question: 'Kann ich etwas rückgängig machen?',
        answer:
          'Ja. „Rückgängig“ und „Wiederholen“ gehen Schritt für Schritt, und „Alte Reihenfolge wiederherstellen“ führt zurück zum Anfang.',
      },
      {
        question: 'Geht es auch mit der Tastatur?',
        answer:
          'Ja. Gehen Sie mit den Pfeiltasten zu einer Seite und verschieben Sie sie mit Alt und einer Pfeiltaste. R dreht sie, Entf markiert sie zum Löschen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät sortiert. Ist die Datei einmal offen, geht das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Links und Lesezeichen führen weiter zur richtigen Seite. Die Liste der Lesezeichen behält ihre eigene Reihenfolge.',
      'Braucht die PDF ein Passwort, behält es die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Geht gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'Seiten sortieren',
  summary: 'Seiten in eine neue Reihenfolge ziehen, drehen oder löschen.',
  keywords: [
    'neu anordnen',
    'pdf seiten neu anordnen',
    'ordnen',
    'verschieben',
    'umsortieren',
    'reihenfolge ändern',
    'organisieren',
  ],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
