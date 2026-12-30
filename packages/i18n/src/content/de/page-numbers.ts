import { countChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const pageNumbers: LocalContent = {
  page: {
    title: 'PDF-Seitenzahlen einfügen kostenlos online',
    description:
      'Seitenzahlen in eine PDF einfügen, oben oder unten, als 1, 1 / 9 oder „Seite 1 von 9“. Das Deckblatt kann frei bleiben. Kostenlos, ohne Hochladen.',
    h1: 'Seitenzahlen in eine PDF einfügen',
    intro:
      'Wählen Sie Position und Aussehen der Seitenzahlen, mit Vorschau auf der Seite. Sie können das Deckblatt auslassen und mit jeder Zahl beginnen.',
    howTo: [
      'Wählen Sie Position und Format.',
      'Soll das Deckblatt frei bleiben, setzen Sie „Erste Seite mit Zahl“ auf 2.',
      'Klicken Sie auf „Seitenzahlen einfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie beginne ich die Seitenzahlen erst auf Seite 3?',
        answer:
          'Setzen Sie „Erste Seite mit Zahl“ auf 3. Die dritte Seite bekommt dann die erste Zahl. Welche das ist, bestimmt „Beginnen mit“.',
      },
      {
        question: 'Was passiert, wenn die Seiten schon Zahlen haben?',
        answer:
          'Die neuen werden darübergelegt, die alten bleiben. Sie gehören zur Seite und lassen sich hier nicht entfernen.',
      },
      {
        question: 'Eine Zahl verdeckt meinen Text. Was tun?',
        answer:
          'Nehmen Sie eine andere Ecke, einen kleineren Abstand vom Rand oder eine kleinere Schrift. Die Vorschau zeigt, wie es aussieht.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Die Zahlen werden auf Ihrem Gerät eingefügt.',
      },
    ],
    goodToKnow: [
      'In „1 / 9“ ist die Gesamtzahl die letzte vergebene Zahl. Ein Deckblatt ohne Zahl zählt nicht mit.',
      '„Seite 1 von 9“ gibt es auch in anderen Sprachen, und dazu Ziffern in arabischer Schrift (١ ٢ ٣).',
      'Mehrere Dateien fortlaufend nummerieren? Dafür gibt es Bates-Nummern.',
      'Zuerst zusammenfügen oder sortieren, zuletzt nummerieren: So stimmen die Zahlen mit der endgültigen Reihenfolge überein.',
      'Die Zahlen sind Teil der Seite. Sie werden also mitgedruckt und in jedem Programm angezeigt.',
    ],
  },
  name: 'Seitenzahlen einfügen',
  summary: 'Die Seiten einer PDF nummerieren.',
  keywords: [
    'nummerieren',
    'seiten nummerieren',
    'seitennummern',
    'pdf seitenzahlen einfügen ab seite 3',
    'paginieren',
    'einfuegen',
  ],
  labels: {
    start: 'Seitenzahlen einfügen',
    working: 'Seitenzahlen werden eingefügt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      position: {
        label: 'Position',
        choices: {
          'top-left': 'Oben links',
          'top-center': 'Oben Mitte',
          'top-right': 'Oben rechts',
          'bottom-left': 'Unten links',
          'bottom-center': 'Unten Mitte',
          'bottom-right': 'Unten rechts',
        },
      },
      format: { label: 'Format', choices: { number: '1', of: '1 / 9', ...countChoices } },
      digits: { label: 'Ziffern', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      firstPage: { label: 'Erste Seite mit Zahl' },
      start: { label: 'Beginnen mit' },
      margin: { label: 'Abstand vom Rand in mm' },
      size: { label: 'Schriftgröße in Punkt' },
      bold: { label: 'Fett' },
    },
  },
  variants: {},
};
