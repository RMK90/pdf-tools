import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Kopf- und Fußzeile in PDF einfügen - kostenlos',
    description:
      'Kopf- und Fußzeile in eine PDF einfügen, mit Seitenzahl, Datum oder eigenem Text an sechs Stellen. Kostenlos, ohne Anmeldung und ohne Hochladen.',
    h1: 'Kopf- und Fußzeile in eine PDF einfügen',
    intro:
      'Schreiben Sie einen Titel, einen Namen oder einen Hinweis an eine von sechs Stellen der Seite. Für die Seitenzahl und das heutige Datum gibt es Schaltflächen.',
    howTo: [
      'Klicken Sie oben oder unten auf eine Stelle der Seite und schreiben Sie.',
      'Fügen Sie über die Schaltflächen Seitenzahl oder Datum ein.',
      'Klicken Sie auf „Kopf- und Fußzeile einfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie füge ich „Seite 3 von 12“ ein?',
        answer:
          'Klicken Sie auf eine Stelle und dann auf „Seite X von Y“. Dort stehen dann {page} und {pages}, und auf jeder Seite werden daraus die richtigen Zahlen. Den Text drumherum können Sie ändern.',
      },
      {
        question: 'In welcher Sprache steht das Datum?',
        answer:
          'Auf Deutsch, oder in der Sprache, die Sie unter „Sprache von Datum und Seitenangabe“ wählen. Sie können das Datum auch selbst eintippen.',
      },
      {
        question: 'Kann ich in eine PDF eine Kopfzeile einfügen, wenn schon eine da ist?',
        answer:
          'Ja. Die alte bleibt, und Ihre wird darübergelegt. Ändern Sie den Abstand vom Rand, wenn sie sich überlappen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Der Text wird auf Ihrem Gerät eingefügt.',
      },
    ],
    goodToKnow: [
      'Langer Text bleibt in einer Zeile und kann in den Text daneben laufen. Die Vorschau zeigt das.',
      'Bei Dokumenten, die von rechts nach links gelesen werden, tauschen die beiden Seiten den Platz.',
      'Der Text steht auf jeder Seite. Soll das Deckblatt frei bleiben, trennen Sie es vorher ab und fügen Sie es danach wieder an.',
    ],
  },
  name: 'Kopf- und Fußzeile',
  summary: 'Titel, Seitenzahl oder Datum auf jede Seite setzen.',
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
