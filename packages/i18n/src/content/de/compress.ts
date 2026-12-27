import type { OptionLabels, LocalContent } from '../types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<string, OptionLabels>> = {
  grayscale: { label: 'Bilder in Graustufen umwandeln' },
  stripMetadata: { label: 'Titel, Verfasser und andere Metadaten entfernen' },
};

export const compress: LocalContent = {
  page: {
    title: 'PDF komprimieren kostenlos online - PDF verkleinern',
    description:
      'PDF komprimieren ohne Anmeldung, für E-Mails und Formulare. Sie wählen, wie stark die Datei schrumpft. Text bleibt scharf, nichts wird hochgeladen.',
    h1: 'PDF komprimieren',
    intro:
      'Hier verkleinern Sie eine PDF über die Bilder darin. Text bleibt scharf und durchsuchbar, und vor dem Herunterladen können Sie die erste Seite vergleichen. Nichts wird hochgeladen.',
    howTo: [
      'Fügen Sie Ihre PDF-Datei hinzu.',
      'Wählen Sie eine Stufe. „Ausgewogen“ passt für die meisten Dateien.',
      'Klicken Sie auf „PDF komprimieren“, vergleichen Sie und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Welche Stufe soll ich nehmen?',
        answer:
          '„Ausgewogen“ passt für die meisten Dateien und ist am Bildschirm klar (150 dpi). „Leicht“ eignet sich zum Drucken (220 dpi), „Stark“, wenn nur die Größe zählt (100 dpi).',
      },
      {
        question: 'Wie viel kleiner wird die Datei?',
        answer:
          'Das hängt vom Inhalt ab. Scans und Dateien mit vielen Fotos schrumpfen oft auf einen Bruchteil, reiner Text kaum. Beide Größen sehen Sie vor dem Herunterladen.',
      },
      {
        question: 'Kann ich im Text danach noch suchen?',
        answer:
          'Ja. Nur Bilder werden verkleinert. Text, Links, Lesezeichen und Formularfelder bleiben unberührt.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät komprimiert.',
      },
    ],
    goodToKnow: [
      'Wird das Ergebnis nicht kleiner, bekommen Sie Ihr Original zurück.',
      'Eine Datei mit Passwort behält ihr Passwort.',
      'Brauchen Sie eine bestimmte Größe, etwa unter 200 KB? Dafür gibt es „Auf Größe komprimieren“.',
      'Scans in Schwarz-Weiß, durchsichtige Stellen und Anhänge werden nicht angetastet.',
      'Komprimieren Sie nur einmal, und zwar das Original. Jedes weitere Mal kostet Qualität und spart wenig.',
    ],
  },
  name: 'PDF komprimieren',
  summary: 'Macht eine PDF-Datei kleiner. Text bleibt scharf.',
  keywords: [
    'verkleinern',
    'pdf verkleinern',
    'reduzieren',
    'kleiner machen',
    'dateigröße',
    'größe',
    'groesse',
    'e-mail',
    'pdf komprimieren ohne anmeldung',
  ],
  labels: {
    start: 'PDF komprimieren',
    working: 'Wird komprimiert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      preset: {
        label: 'Stufe',
        choices: { light: 'Leicht', balanced: 'Ausgewogen', strong: 'Stark' },
        hints: {
          light: 'Bilder bleiben scharf, auch im Druck.',
          balanced: 'Bilder bleiben am Bildschirm klar. Gut für E-Mails und Formulare.',
          strong: 'Die kleinste Datei. Beim Vergrößern fehlen in Bildern Einzelheiten.',
        },
      },
      ...extraLabels,
    },
  },
  variants: {},
};
