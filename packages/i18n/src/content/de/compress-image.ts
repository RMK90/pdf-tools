import type { LocalContent } from '../types.ts';

export const compressImage: LocalContent = {
  page: {
    title: 'Bild komprimieren kostenlos online - JPG und PNG',
    description:
      'Komprimieren Sie Bilder, ohne Breite und Höhe zu ändern. Qualität wählen und die Dateigröße vorher und nachher vergleichen. Kostenlos, ohne Hochladen.',
    h1: 'Bild komprimieren',
    intro:
      'Machen Sie Fotos klein genug für eine E-Mail oder eine Website. Sie wählen die Qualität: Die Datei schrumpft, das Bild behält alle Pixel. Nichts wird hochgeladen.',
    howTo: [
      'Fügen Sie ein Bild oder mehrere hinzu.',
      'Wählen Sie eine Qualität. „Ausgewogen“ ist ein guter Anfang.',
      'Klicken Sie auf „Bilder komprimieren“, vergleichen Sie und laden Sie sie herunter.',
    ],
    faq: [
      {
        question: 'Welche Qualität soll ich wählen?',
        answer:
          'Beginnen Sie mit „Ausgewogen“ und achten Sie auf Gesichter, Text und glatten Himmel. Sehen Sie dort Spuren, nehmen Sie „Beste Qualität“. „Kleinste Datei“ ist für Vorschaubilder und Nachrichten.',
      },
      {
        question: 'Wie bringe ich ein Bild unter eine bestimmte Zahl von KB?',
        answer:
          'Mit „Bildgröße ändern“. Geben Sie dort die Grenze ein, und Sie bekommen die beste Qualität, die hineinpasst.',
      },
      {
        question: 'Warum wurde mein Bild nicht kleiner?',
        answer:
          'Es war wohl schon komprimiert. Ist die neue Fassung nicht kleiner, bekommen Sie Ihr Original zurück.',
      },
      {
        question: 'Werden meine Bilder hochgeladen?',
        answer: 'Nein. Sie werden auf Ihrem Gerät komprimiert.',
      },
    ],
    goodToKnow: [
      'JPG verliert ein paar feine Einzelheiten. PNG wird auf 256 Farben begrenzt und bleibt durchsichtig. Hat es weniger Farben, geht nichts verloren.',
      'WebP bleibt WebP. Andere Formate werden zu JPG.',
      'Ort, Datum und Kameradaten werden entfernt, außer wenn Sie Ihr Original zurückbekommen.',
      'Komprimieren Sie ein JPG nicht zweimal. Nehmen Sie das Original und eine geringere Qualität.',
      'Zum Drucken wählen Sie „Beste Qualität“ oder schicken das Original.',
    ],
  },
  name: 'Bilder komprimieren',
  summary: 'Macht JPG- und PNG-Dateien kleiner.',
  keywords: [
    'jpg komprimieren',
    'png komprimieren',
    'foto verkleinern',
    'fotos',
    'qualität',
    'dateigröße',
    'webp',
  ],
  labels: {
    start: 'Bilder komprimieren',
    working: 'Wird komprimiert…',
    done: 'Ihre Bilder sind fertig',
    options: {
      quality: {
        label: 'Qualität',
        choices: { high: 'Beste Qualität', medium: 'Ausgewogen', low: 'Kleinste Datei' },
        hints: {
          high: 'Vom Original kaum zu unterscheiden.',
          medium: 'Für Websites und E-Mails.',
          low: 'Spuren können sichtbar sein. Für Vorschaubilder und Nachrichten.',
        },
      },
    },
  },
  variants: {},
};
