import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'PDF zusammenfügen kostenlos online - ohne Anmeldung',
    description:
      'PDF-Dateien zusammenfügen und in beliebiger Reihenfolge zu einer verbinden. Kostenlos und ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'PDF-Dateien zusammenfügen',
    intro:
      'Hier können Sie mehrere PDF-Dateien zu einer verbinden, in der Reihenfolge, die Sie möchten. Alles läuft in Ihrem Browser, nichts wird hochgeladen.',
    howTo: [
      'Fügen Sie Ihre PDF-Dateien hinzu.',
      'Ziehen Sie sie in die gewünschte Reihenfolge.',
      'Klicken Sie auf „PDF zusammenfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie viele Dateien gehen, und wie groß dürfen sie sein?',
        answer:
          'So viele Sie möchten. Bei der Größe kommt es auf Ihr Gerät an: zusammen etwa 200 MB am Computer und 60 MB am Smartphone.',
      },
      {
        question: 'Werden meine Dateien hochgeladen?',
        answer:
          'Nein. Sie werden auf Ihrem Gerät zusammengefügt. Sobald die Seite geladen ist, geht das sogar ohne Internet.',
      },
      {
        question: 'Kann ich PDF-Dateien mit Passwort zusammenfügen?',
        answer: 'Ja, wenn Sie das Passwort kennen. Die neue Datei hat dann keines mehr.',
      },
      {
        question: 'Bleiben Lesezeichen, Links und Formularfelder erhalten?',
        answer:
          'Ja, auch Kommentare und Seitengrößen. Digitale Signaturen nicht: Signieren Sie nach dem Zusammenfügen neu.',
      },
    ],
    goodToKnow: [
      'Anhänge und Dokumenteigenschaften (Titel, Verfasser) werden nicht übernommen.',
      'Haben zwei Dateien ein Formularfeld mit demselben Namen, wird das zweite umbenannt. So behalten beide ihren Inhalt.',
      'Eine Datei, die sich auch so öffnen lässt, wird normal eingefügt, selbst wenn Drucken oder Kopieren eingeschränkt war.',
      'Mehr als 500 MB zusammen lassen sich nicht hinzufügen.',
    ],
  },
  name: 'PDFs zusammenfügen',
  summary: 'Macht aus mehreren PDF-Dateien eine.',
  keywords: [
    'verbinden',
    'zusammenführen',
    'vereinen',
    'kombinieren',
    'aneinanderhängen',
    'eine datei',
    'pdf zusammenfügen ohne anmeldung',
    'zusammenfuegen',
    'merge',
  ],
  labels: {
    start: 'PDF zusammenfügen',
    working: 'Wird zusammengefügt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
