import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'PDF-Passwort entfernen kostenlos - PDF entsperren',
    description:
      'Entfernen Sie ein Passwort, das Sie kennen, und Einschränkungen beim Drucken, Kopieren und Bearbeiten. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'Passwort aus einer PDF entfernen',
    intro:
      'Wenn Sie das Passwort kennen, können Sie die PDF entsperren und eine Kopie speichern, die sich ohne Passwort öffnet. Auch Drucken, Kopieren und Bearbeiten gehen dann. Nichts wird hochgeladen.',
    howTo: [
      'Geben Sie das Passwort ein, falls die Datei danach fragt.',
      'Klicken Sie auf „PDF entsperren“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Geht das auch, wenn ich das Passwort nicht kenne?',
        answer:
          'Nein. Braucht die Datei zum Öffnen ein Passwort, müssen Sie es eingeben. Hier wird nichts erraten oder geknackt.',
      },
      {
        question:
          'Meine PDF öffnet sich, lässt sich aber nicht drucken oder kopieren. Hilft das hier?',
        answer:
          'Ja. Die Datei ist eingeschränkt, hat aber kein Passwort zum Öffnen. Sie brauchen also nichts einzugeben, und Ihre Kopie hat keine Einschränkungen mehr.',
      },
      {
        question: 'Darf ich eine PDF entsperren?',
        answer:
          'Ja, wenn sie Ihnen gehört oder Sie die Erlaubnis haben. Gesetze und Vereinbarungen über das Dokument gelten weiter.',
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
      'Passwort vergessen? Fragen Sie, wer Ihnen die Datei geschickt hat. Aus der PDF lässt es sich nicht ermitteln.',
    ],
  },
  name: 'PDF entsperren',
  summary: 'Entfernt ein Passwort, das Sie kennen, und Drucksperren.',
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
