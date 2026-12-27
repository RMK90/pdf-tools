import type { LocalContent } from '../types.ts';

export const bates: LocalContent = {
  page: {
    title: 'Bates-Nummerierung für PDF kostenlos online',
    description:
      'Versehen Sie eine oder mehrere PDF-Dateien mit Bates-Nummern. Die Zählung läuft von Datei zu Datei weiter, mit eigenem Präfix. Ohne Hochladen.',
    h1: 'Bates-Nummern in PDFs einfügen',
    intro:
      'Jede Seite bekommt eine eigene Nummer, etwa ABC-000123, auch über mehrere Dateien hinweg. Erste und letzte Nummer jeder Datei sehen Sie schon vorher in der Liste.',
    howTo: [
      'Fügen Sie Ihre Dateien hinzu und ziehen Sie sie in die richtige Reihenfolge.',
      'Legen Sie Text, erste Nummer und Anzahl der Stellen fest.',
      'Klicken Sie auf „Bates-Nummern einfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Was ist eine Bates-Nummerierung?',
        answer:
          'Eine fortlaufende Zählung über einen ganzen Satz von Dokumenten. „ABC-000123“ bezeichnet dann genau eine Seite. Kanzleien, Prüfer und Archive arbeiten damit.',
      },
      {
        question: 'Wie setze ich eine frühere Zählung fort?',
        answer:
          'Geben Sie als erste Nummer die nächste freie ein, mit demselben Text und derselben Anzahl von Stellen.',
      },
      {
        question: 'Bekomme ich eine PDF-Datei oder mehrere?',
        answer:
          'So viele, wie Sie hinzugefügt haben, einzeln oder als ZIP. Möchten Sie nur eine, fügen Sie die Dateien vorher zusammen.',
      },
      {
        question: 'Werden meine Dateien hochgeladen?',
        answer: 'Nein. Sie werden auf Ihrem Gerät nummeriert.',
      },
    ],
    goodToKnow: [
      'Die Nummern folgen der Reihenfolge der Liste. Verschieben Sie eine Datei, ändert sich ihr Bereich sofort.',
      'Nach 999 kommt bei drei Stellen 1000. Wählen Sie gleich genug Stellen, damit sich Dateien und Listen richtig sortieren.',
      'Die Nummern sind durchsuchbarer Text und mit einem PDF-Editor änderbar. Schützen Sie die fertigen Dateien, wenn das wichtig ist.',
      'Text und Nummer zusammen bezeichnen eine einzige Seite. Vergeben Sie einen Bereich also nie zweimal.',
    ],
  },
  name: 'Bates-Nummerierung',
  summary: 'Nummeriert mehrere PDF-Dateien fortlaufend.',
  keywords: [
    'bates stempel',
    'mehrere dateien',
    'akten',
    'kanzlei',
    'anlage',
    'fortlaufend nummerieren',
    'paginieren',
  ],
  labels: {
    start: 'Bates-Nummern einfügen',
    working: 'Bates-Nummern werden eingefügt…',
    done: 'Ihre PDF-Dateien sind fertig',
    options: {
      prefix: { label: 'Text vor der Nummer' },
      start: { label: 'Erste Nummer' },
      length: { label: 'Anzahl der Stellen, mit führenden Nullen' },
      suffix: { label: 'Text nach der Nummer' },
      position: {
        label: 'Position',
        choices: {
          'bottom-right': 'Unten rechts',
          'bottom-center': 'Unten Mitte',
          'bottom-left': 'Unten links',
          'top-right': 'Oben rechts',
          'top-center': 'Oben Mitte',
          'top-left': 'Oben links',
        },
      },
      digits: { label: 'Ziffern', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Abstand vom Rand in mm' },
      size: { label: 'Schriftgröße in Punkt' },
      bold: { label: 'Fett' },
    },
  },
  variants: {},
};
