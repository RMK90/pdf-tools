import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'PDF-Formular ausfüllen kostenlos online',
    description:
      'Füllen Sie PDF-Formularfelder direkt auf der Seite aus. Die Antworten bleiben änderbar oder werden fest eingefügt. Kostenlos und ohne Hochladen.',
    h1: 'PDF-Formular ausfüllen',
    intro:
      'Tragen Sie Ihre Antworten direkt auf der Seite in die Felder ein. Sie bleiben änderbar, oder Sie fügen sie fest in die Seite ein.',
    howTo: [
      'Füllen Sie die Felder aus. Die Tabulatortaste springt zum nächsten.',
      'Entscheiden Sie, ob die Antworten änderbar bleiben.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Warum hat mein Formular keine Felder?',
        answer:
          'Es sieht nur aus wie ein Formular: Linien und Kästchen sind nur gezeichnet. Mit „Text in eine PDF einfügen“ schreiben Sie darauf.',
      },
      {
        question: 'Warum lassen sich manche amtlichen Formulare hier nicht ausfüllen?',
        answer:
          'Sie verwenden das XFA-Format, und oft steht darin nur „Please wait“. Kaum ein Programm kann es anzeigen. Bitten Sie den Absender um ein normales PDF-Formular.',
      },
      {
        question: 'Werden Summen berechnet?',
        answer:
          'Nein. Skripte in Dokumenten laufen hier nie, zu Ihrer Sicherheit. Tragen Sie Summen selbst ein und prüfen Sie Ihre Antworten, denn das Formular kann es nicht.',
      },
      {
        question: 'Wird hochgeladen, was ich eintrage?',
        answer:
          'Nein. Das Formular wird auf Ihrem Gerät ausgefüllt und gespeichert, und Ihre Antworten werden nirgends aufbewahrt.',
      },
    ],
    goodToKnow: [
      'Fest eingefügte Antworten werden zu normalem Text. Sie lassen sich dann nicht mehr mit einem Klick ändern.',
      'Umlaute und ß funktionieren. Ändern Sie das Feld in einem anderen Programm, sieht die Schrift dort vielleicht anders aus.',
      'Unterschriftsfelder bleiben leer. Eine gezeichnete Unterschrift setzen Sie danach mit „PDF unterschreiben“.',
      'Felder, die ein Skript berechnen würde, behalten ihren bisherigen Wert.',
    ],
  },
  name: 'Formular ausfüllen',
  summary: 'Die Felder eines PDF-Formulars ausfüllen.',
  keywords: ['felder', 'antrag', 'formulare', 'pdf ausfüllen', 'eintragen', 'am pc', 'ausfuellen'],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      flatten: { label: 'Antworten fest einfügen' },
    },
  },
  variants: {},
};
