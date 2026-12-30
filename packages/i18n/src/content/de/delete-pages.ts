import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: 'PDF-Seiten löschen kostenlos online',
    description:
      'Löschen Sie einzelne Seiten aus einer PDF und speichern Sie den Rest als neue Datei. Seiten anklicken oder Zahlen eintippen. Kostenlos, ohne Anmeldung.',
    h1: 'Seiten aus einer PDF löschen',
    intro:
      'Klicken Sie auf die Seiten, die Sie nicht brauchen, und speichern Sie den Rest als neue Datei. Ihr Original bleibt unverändert.',
    howTo: [
      'Klicken Sie auf die Seiten, oder tippen Sie sie ein: 2, 4-6.',
      'Klicken Sie auf „Seiten löschen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Lassen sich gelöschte Seiten wiederherstellen?',
        answer:
          'Aus der neuen Datei nicht: Sie sind entfernt, nicht nur ausgeblendet. Ihr Original enthält sie weiterhin. Bewahren Sie es auf, falls Sie die Seiten noch brauchen.',
      },
      {
        question: 'Wie entferne ich leere Seiten?',
        answer:
          'Klicken Sie jede in der Seitenansicht an. Automatisch erkannt werden sie nicht, denn auf einer scheinbar leeren Seite kann ein Stempel oder eine Notiz stehen.',
      },
      {
        question: 'Ändern sich die gedruckten Seitenzahlen?',
        answer:
          'Nein. Eine gedruckte Seitenzahl gehört zu ihrer Seite. Wo Seiten fehlen, entsteht also eine Lücke.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät entfernt. Sobald die Datei geöffnet ist, klappt das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Lesezeichen und Links, die zu einer gelöschten Seite führen, werden mit ihr entfernt.',
      'Mindestens eine Seite muss übrig bleiben.',
      'Ist die PDF mit einem Passwort geschützt, gilt es auch für die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Funktioniert gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'Seiten löschen',
  summary: 'Seiten aus einer PDF entfernen.',
  keywords: ['entfernen', 'seiten entfernen', 'leere seiten', 'weglassen', 'loeschen'],
  labels: {
    start: 'Seiten löschen',
    working: 'Seiten werden gelöscht…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
