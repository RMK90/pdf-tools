import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'PDF vergleichen online kostenlos - Unterschiede finden',
    description:
      'Vergleichen Sie zwei PDF-Dateien nebeneinander. Unterschiede in Wörtern, Zeichnungen und Seiten werden markiert. Kostenlos und ohne Anmeldung.',
    h1: 'Zwei PDFs vergleichen',
    intro:
      'Sehen Sie, was sich zwischen zwei Fassungen eines Vertrags, Berichts oder Plans geändert hat. Änderungen sind auf beiden Seiten markiert, und eine Liste führt Sie hindurch.',
    howTo: [
      'Fügen Sie zuerst die ältere Version hinzu, dann die neuere.',
      'Klicken Sie auf „PDFs vergleichen“.',
      'Gehen Sie die Änderungen mit den Pfeilen oder der Liste durch.',
    ],
    faq: [
      {
        question: 'Was zählt als Unterschied?',
        answer:
          'Geänderte, neue oder entfernte Wörter, neue oder fehlende Seiten, eine andere Seitengröße und alles, was sonst anders aussieht. Ein Wort, das nur in die nächste Zeile rutscht, zählt nicht.',
      },
      {
        question: 'Kann ich gescannte PDF-Dateien vergleichen?',
        answer:
          'Nur nach ihrem Aussehen, denn Scans enthalten keine Wörter. Zwei Scans desselben Blatts sind nie ganz gleich, rechnen Sie also mit vielen falschen Markierungen.',
      },
      {
        question: 'Warum ist so viel markiert, obwohl der Text gleich ist?',
        answer:
          'Tabellen und Bilder, die nach unten gerutscht sind, sehen dort anders aus. Suchen Sie in der Liste nach Einträgen, die Wörter nennen.',
      },
      {
        question: 'Werden meine Dateien hochgeladen?',
        answer: 'Nein. Sie werden auf Ihrem Gerät verglichen.',
      },
    ],
    goodToKnow: [
      'Das Tool zeigt, was Sie lesen sollten, ersetzt das Lesen aber nicht. Text in Bildern und verborgene Notizen werden nicht als Wörter verglichen.',
      'Eine verschobene Seite erscheint an einer Stelle als entfernt und an einer anderen als neu, oder als geändert.',
      'Arabisch geht meistens. Vokalzeichen und seltene Schriften können falsche Unterschiede ergeben.',
    ],
  },
  name: 'PDFs vergleichen',
  summary: 'Zeigt, was sich zwischen zwei Fassungen geändert hat.',
  keywords: [
    'unterschiede',
    'änderungen',
    'versionen',
    'fassungen',
    'gegenüberstellen',
    'abgleichen',
    'diff',
  ],
  labels: {
    start: 'PDFs vergleichen',
    working: 'Wird verglichen…',
    done: 'Unterschiede',
    options: {},
  },
  variants: {},
};
