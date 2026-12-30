import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'PDF zusammenfügen kostenlos online - ohne Anmeldung',
    description:
      'PDF-Dateien zusammenfügen und in beliebiger Reihenfolge zu einer verbinden. Kostenlos und ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'PDF-Dateien zusammenfügen',
    intro:
      'Verbinden Sie mehrere PDF-Dateien zu einer, in beliebiger Reihenfolge. Lesezeichen, Links und Formularfelder bleiben erhalten.',
    howTo: [
      'Fügen Sie Ihre PDF-Dateien hinzu.',
      'Ziehen Sie sie in die gewünschte Reihenfolge.',
      'Klicken Sie auf „PDF zusammenfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Gibt es eine Grenze für Anzahl oder Größe?',
        answer:
          'Für die Anzahl nicht. Die Größe hängt von Ihrem Gerät ab: zusammen etwa 200 MB am Computer, 60 MB am Smartphone.',
      },
      {
        question: 'Werden meine Dateien hochgeladen?',
        answer:
          'Nein. Sie werden auf Ihrem Gerät zusammengefügt. Sobald die Seite geladen ist, klappt das sogar ohne Internet.',
      },
      {
        question: 'Kann ich PDF-Dateien mit Passwort zusammenfügen?',
        answer: 'Ja, wenn Sie das Passwort kennen. Die neue Datei hat dann kein Passwort mehr.',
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
      'Eine Datei, die sich ohne Passwort öffnen lässt, wird normal eingefügt, selbst wenn Drucken oder Kopieren eingeschränkt war.',
      'Dateien mit zusammen mehr als 500 MB lassen sich nicht hinzufügen.',
    ],
  },
  name: 'PDFs zusammenfügen',
  summary: 'Mehrere PDF-Dateien zu einer verbinden.',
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
