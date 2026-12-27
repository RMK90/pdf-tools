import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Kopf- und Fußzeile in PDF einfügen - kostenlos',
    description:
      'Kopf- und Fußzeile in eine PDF einfügen, mit Seitenzahl, Datum oder eigenem Text an sechs Stellen. Kostenlos, ohne Anmeldung und ohne Hochladen.',
    h1: 'Kopf- und Fußzeile in eine PDF einfügen',
    intro:
      'Schreiben Sie Titel, Namen oder Hinweis direkt auf die Seite, an einer von sechs Stellen. Seitenzahl und heutiges Datum fügen Sie mit einem Klick ein. Nichts wird hochgeladen.',
    howTo: [
      'Klicken Sie oben oder unten auf eine Stelle der Seite und schreiben Sie.',
      'Fügen Sie mit den Knöpfen Seitenzahl oder Datum ein.',
      'Klicken Sie auf „Kopf- und Fußzeile einfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie füge ich „Seite 3 von 12“ ein?',
        answer:
          'Klicken Sie auf eine Stelle und dann auf „Seite X von Y“. Dort steht {page} und {pages}, woraus auf jeder Seite die richtige Zahl wird. Die Wörter darum können Sie ändern.',
      },
      {
        question: 'In welcher Sprache steht das Datum?',
        answer:
          'Auf Deutsch, oder in der Sprache, die Sie unter „Sprache von Datum und Seitenangabe“ wählen. Sie können das Datum auch selbst eintippen.',
      },
      {
        question: 'Kann ich in eine PDF eine Kopfzeile einfügen, wenn schon eine da ist?',
        answer:
          'Ja. Die alte bleibt, und Ihre kommt dazu. Ändern Sie den Abstand vom Rand, wenn sich beide überdecken.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Der Text wird auf Ihrem Gerät eingefügt.',
      },
    ],
    goodToKnow: [
      'Langer Text bleibt in einer Zeile und kann in den Text daneben laufen. Die Vorschau zeigt das.',
      'Hat das Dokument die Leserichtung von rechts nach links, tauschen die beiden Seiten ihren Platz.',
      'Der Text kommt auf jede Seite. Soll das Deckblatt frei bleiben, trennen Sie es vorher ab und fügen Sie es danach wieder an.',
    ],
  },
  name: 'Kopf- und Fußzeile',
  summary: 'Setzt Titel, Seitenzahl oder Datum auf jede Seite.',
  keywords: [
    'kopfzeile',
    'fußzeile',
    'fusszeile',
    'pdf kopfzeile einfügen',
    'datum',
    'titel',
    'briefkopf',
    'oben',
    'unten',
  ],
  labels: {
    start: 'Kopf- und Fußzeile einfügen',
    working: 'Kopf- und Fußzeile werden eingefügt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      direction: {
        label: 'Leserichtung des Dokuments',
        choices: { ltr: 'Von links nach rechts', rtl: 'Von rechts nach links' },
      },
      language: { label: 'Sprache von Datum und Seitenangabe', choices: languageChoices },
      headerStart: { label: 'Kopfzeile, Anfang' },
      headerCenter: { label: 'Kopfzeile, Mitte' },
      headerEnd: { label: 'Kopfzeile, Ende' },
      footerStart: { label: 'Fußzeile, Anfang' },
      footerCenter: { label: 'Fußzeile, Mitte' },
      footerEnd: { label: 'Fußzeile, Ende' },
      digits: { label: 'Ziffern', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Abstand vom Rand in mm' },
      size: { label: 'Schriftgröße in Punkt' },
      bold: { label: 'Fett' },
    },
  },
  variants: {},
};
