import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'PDF-Passwort entfernen kostenlos - PDF entsperren',
    description:
      'Entfernen Sie das Passwort einer PDF und die Einschränkungen beim Drucken, Kopieren und Bearbeiten. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'Passwort aus einer PDF entfernen',
    intro:
      'Sie bekommen eine Kopie, die sich ohne Passwort öffnen lässt. Einschränkungen beim Drucken, Kopieren und Bearbeiten werden ebenfalls entfernt.',
    howTo: [
      'Geben Sie das Passwort ein, falls die Datei danach fragt.',
      'Klicken Sie auf „PDF entsperren“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Kann ich eine PDF ohne das Passwort entsperren?',
        answer:
          'Nur, wenn sie sich ohne Passwort öffnen lässt: Dann werden die Einschränkungen beim Drucken, Kopieren und Bearbeiten entfernt. Passwörter werden nie erraten, und ein vergessenes lässt sich nicht ermitteln.',
      },
      {
        question: 'Wie entsperre ich eine PDF zum Bearbeiten oder Drucken?',
        answer:
          'Klicken Sie auf „PDF entsperren“. Öffnet sich die Datei ohne Passwort, müssen Sie nichts eingeben. Ihre Kopie hat keine Einschränkungen mehr.',
      },
      {
        question: 'Darf ich eine PDF entsperren?',
        answer:
          'Ja, wenn sie Ihnen gehört oder Sie die Erlaubnis haben. Gesetze und Vereinbarungen zum Dokument gelten weiterhin.',
      },
      {
        question: 'Werden meine Datei oder mein Passwort hochgeladen?',
        answer: 'Nein. Die Datei wird auf Ihrem Gerät entsperrt, und das Passwort verlässt es nie.',
      },
    ],
    goodToKnow: [
      'Seiten, Text, Lesezeichen, Links, Kommentare und Formularfelder bleiben, wie sie sind.',
      'Eine digitale Signatur ist in der entsperrten Kopie nicht mehr gültig.',
      'Hatte die Datei weder Passwort noch Einschränkungen, bekommen Sie sie unverändert zurück.',
      'Passwort vergessen? Fragen Sie die Person, die Ihnen die Datei geschickt hat.',
    ],
  },
  name: 'PDF entsperren',
  summary: 'Das Passwort einer PDF entfernen.',
  keywords: [
    'entsperren',
    'pdf entsperren',
    'passwort entfernen',
    'kennwort entfernen',
    'entschlüsseln',
    'schreibschutz aufheben',
    'öffnen',
  ],
  labels: {
    start: 'PDF entsperren',
    working: 'Wird entsperrt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
