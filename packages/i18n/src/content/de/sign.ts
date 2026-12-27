import type { LocalContent } from '../types.ts';

export const sign: LocalContent = {
  page: {
    title: 'PDF unterschreiben online kostenlos - ohne Anmeldung',
    description:
      'Unterschreiben Sie eine PDF online: Unterschrift zeichnen, tippen oder als Bild einfügen, auf Wunsch mit Datum. Kostenlos und ohne Hochladen.',
    h1: 'PDF unterschreiben',
    intro:
      'Zeichnen Sie Ihre Unterschrift, tippen Sie Ihren Namen oder nehmen Sie ein Foto davon. Es ist eine sichtbare Unterschrift wie Tinte auf Papier, keine mit Zertifikat.',
    howTo: [
      'Zeichnen oder tippen Sie Ihre Unterschrift, oder fügen Sie ein Bild ein.',
      'Ziehen Sie sie an ihren Platz und passen Sie die Größe an.',
      'Klicken Sie auf „PDF unterschreiben“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Ist das eine digitale Signatur?',
        answer:
          'Nein, nur ein sichtbares Bild ohne Zertifikat. Es beweist nicht, wer unterschrieben hat oder dass die Datei unverändert ist. Ob das genügt, hängt vom Recht und vom Empfänger ab.',
      },
      {
        question: 'Kann ich mehrere Seiten unterschreiben?',
        answer:
          'Ja. Setzen Sie Ihre Unterschrift auf eine weitere Seite, oder mit „Auf jeder Seite“ überall an dieselbe Stelle.',
      },
      {
        question: 'Wie nehme ich ein Foto meiner Unterschrift?',
        answer:
          'Unterschreiben Sie mit dunklem Stift auf weißem Papier und fotografieren Sie bei gutem Licht. Das Papier lässt sich entfernen, sodass nur die Tinte zu sehen ist.',
      },
      {
        question: 'Werden meine Datei oder meine Unterschrift hochgeladen?',
        answer:
          'Nein. Beide bleiben auf Ihrem Gerät, und Ihre Unterschrift ist weg, sobald Sie die Seite schließen.',
      },
    ],
    goodToKnow: [
      'Ihren Namen können Sie in lateinischer oder arabischer Schrift tippen. Für jede gibt es einen Schriftstil.',
      'Die Unterschrift wird Teil der Seite. Sie lässt sich nicht verschieben wie ein Kommentar, mit einem PDF-Editor aber noch ändern.',
      'Eine vorhandene Signatur mit Zertifikat wird ungültig. Setzen Sie zuerst die sichtbare Unterschrift und signieren Sie zuletzt mit Zertifikat.',
      'Wird ein Zertifikat verlangt, brauchen Sie einen Dienst, der eines ausstellt.',
      'Ist das Dokument ein Formular? Füllen Sie es zuerst aus und unterschreiben Sie zuletzt.',
    ],
  },
  name: 'PDF unterschreiben',
  summary: 'Unterschrift zeichnen, tippen oder als Bild einfügen.',
  keywords: [
    'unterschrift',
    'signieren',
    'signatur',
    'pdf signieren',
    'zeichnen',
    'kürzel',
    'unterzeichnen',
  ],
  labels: {
    start: 'PDF unterschreiben',
    working: 'Wird unterschrieben…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
  },
  variants: {},
};
