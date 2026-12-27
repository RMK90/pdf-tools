import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: 'PDF-Seiten löschen kostenlos online',
    description:
      'Löschen Sie einzelne Seiten aus einer PDF und speichern Sie den Rest als neue Datei. Seiten anklicken oder Zahlen eintippen. Kostenlos, ohne Anmeldung.',
    h1: 'Seiten aus einer PDF löschen',
    intro:
      'Klicken Sie auf die Seiten, die weg sollen, und Sie bekommen eine neue Datei ohne sie. Ihr Original bleibt unverändert, und nichts wird hochgeladen.',
    howTo: [
      'Klicken Sie auf die Seiten, oder tippen Sie sie ein: 2, 4-6.',
      'Klicken Sie auf „Seiten löschen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Lassen sich gelöschte Seiten wiederherstellen?',
        answer:
          'Aus der neuen Datei nicht: Sie sind entfernt, nicht nur ausgeblendet. In Ihrem Original sind sie noch da. Heben Sie es auf, falls Sie die Seiten noch brauchen.',
      },
      {
        question: 'Wie entferne ich leere Seiten?',
        answer:
          'Klicken Sie jede in der Übersicht an. Automatisch gesucht wird nicht, denn auf einer scheinbar leeren Seite kann ein Stempel oder eine Notiz stehen.',
      },
      {
        question: 'Ändern sich die gedruckten Seitenzahlen?',
        answer:
          'Nein. Eine gedruckte Zahl gehört zu ihrer Seite. Wo Seiten fehlen, entsteht also eine Lücke.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät entfernt. Ist die Datei einmal offen, geht das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Lesezeichen und Links, die zu einer gelöschten Seite führen, werden mit ihr entfernt.',
      'Mindestens eine Seite muss bleiben.',
      'Braucht die PDF ein Passwort, behält es die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Geht gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'Seiten löschen',
  summary: 'Entfernt die Seiten, die Sie nicht brauchen.',
  keywords: ['entfernen', 'seiten entfernen', 'leere seiten', 'weglassen', 'loeschen'],
  labels: {
    start: 'Seiten löschen',
    working: 'Seiten werden gelöscht…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
