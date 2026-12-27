import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'PDF-Formular ausfüllen kostenlos online',
    description:
      'Füllen Sie die Felder eines PDF-Formulars direkt im Browser aus. Kostenlos und ohne Anmeldung, und was Sie eintragen, verlässt Ihr Gerät nicht.',
    h1: 'PDF-Formular ausfüllen',
    intro:
      'Füllen Sie das Formular direkt auf der Seite aus. Die Felder können änderbar bleiben, oder Sie machen Ihre Antworten unveränderbar. Nichts wird hochgeladen.',
    howTo: [
      'Füllen Sie die Felder aus. Die Tabulatortaste springt zum nächsten.',
      'Entscheiden Sie, ob die Antworten änderbar bleiben.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Warum hat mein Formular keine Felder?',
        answer:
          'Es sieht nur aus wie ein Formular: Linien und Kästchen sind bloß gezeichnet. Mit „Text in eine PDF einfügen“ schreiben Sie darauf.',
      },
      {
        question: 'Warum lassen sich manche amtlichen Formulare hier nicht ausfüllen?',
        answer:
          'Sie benutzen das Format XFA, und oft steht darin nur „Please wait“. Kaum ein Programm zeigt es an. Bitten Sie den Absender um ein normales PDF-Formular.',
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
      'Unveränderbare Antworten werden zu normalem Text. Ein Klick auf das Feld genügt dann nicht mehr, um sie zu ändern.',
      'Arabisch steht mit verbundenen Buchstaben von rechts nach links. Ändern Sie das Feld in einem anderen Programm, fehlt dort vielleicht die Schrift.',
      'Unterschriftsfelder bleiben leer. Eine gezeichnete Unterschrift setzen Sie danach mit „PDF unterschreiben“.',
      'Felder, die ein Skript berechnen würde, behalten ihren bisherigen Wert.',
    ],
  },
  name: 'Formular ausfüllen',
  summary: 'Füllt die Felder eines PDF-Formulars aus.',
  keywords: ['felder', 'antrag', 'formulare', 'pdf ausfüllen', 'eintragen', 'am pc', 'ausfuellen'],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      flatten: { label: 'Antworten unveränderbar machen' },
    },
  },
  variants: {},
};
