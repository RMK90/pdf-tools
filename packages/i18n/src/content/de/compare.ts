import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'PDF vergleichen online kostenlos - Unterschiede finden',
    description:
      'Vergleichen Sie zwei PDF-Dateien nebeneinander. Unterschiede in Wörtern, Zeichnungen und Seiten werden markiert. Kostenlos und ohne Anmeldung.',
    h1: 'Zwei PDFs vergleichen',
    intro:
      'Sehen Sie, was sich zwischen zwei Versionen eines Vertrags, Berichts oder Plans geändert hat. Jede Änderung ist auf beiden Seiten markiert und steht in einer Liste.',
    howTo: [
      'Fügen Sie zuerst die ältere Version hinzu, dann die neuere.',
      'Klicken Sie auf „PDFs vergleichen“.',
      'Gehen Sie die Änderungen mit den Pfeilen oder der Liste durch.',
    ],
    faq: [
      {
        question: 'Was zählt als Unterschied?',
        answer:
          'Geänderte, hinzugefügte oder entfernte Wörter, neue oder fehlende Seiten, eine andere Seitengröße und alles, was sonst anders aussieht. Ein Wort, das nur in die nächste Zeile rutscht, zählt nicht.',
      },
      {
        question: 'Kann ich gescannte PDF-Dateien vergleichen?',
        answer:
          'Nur nach ihrem Aussehen, denn Scans enthalten keine Wörter. Zwei Scans desselben Blatts unterscheiden sich immer ein wenig. Rechnen Sie also mit vielen falschen Markierungen.',
      },
      {
        question: 'Warum ist so viel markiert, obwohl der Text gleich ist?',
        answer:
          'Tabellen und Bilder, die nach unten gerutscht sind, sehen dort anders aus. Achten Sie in der Liste auf Einträge, die Wörter zitieren.',
      },
      {
        question: 'Werden meine Dateien hochgeladen?',
        answer: 'Nein. Sie werden auf Ihrem Gerät verglichen.',
      },
    ],
    goodToKnow: [
      'Text in Bildern und ausgeblendete Notizen werden nicht Wort für Wort verglichen.',
      'Eine verschobene Seite erscheint an einer Stelle als entfernt und an einer anderen als neu, oder als geändert.',
      'Ungewöhnliche Schriften können falsche Unterschiede ergeben.',
    ],
  },
  name: 'PDFs vergleichen',
  summary: 'Unterschiede zwischen zwei PDFs finden.',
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
