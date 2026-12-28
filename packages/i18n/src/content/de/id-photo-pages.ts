import type { PageContent } from '../types.ts';

/** See the English file, and "ID photos" in docs/KEYWORDS.md. */
export const idPhotoPages: Readonly<Record<string, PageContent>> = {
  'id-photo': {
    title: 'Passbild zuschneiden online kostenlos - 35 x 45 mm',
    description:
      'Passbild zuschneiden auf 35 x 45 mm oder die Größe eines anderen Landes: Dokument wählen, Rahmen setzen, speichern. Kostenlos und ohne Hochladen.',
    h1: 'Passbild zuschneiden',
    summary: 'Für Ausweise, Visa und Formulare, genau in Millimetern oder Pixeln.',
    intro:
      'Für Krankenkassenkarte, Bahnkarte, Verein oder Bewerbung: Wählen Sie Land und Dokument, setzen Sie den Rahmen und speichern Sie das Foto genau im richtigen Format.',
    howTo: [
      'Fügen Sie ein Foto hinzu und wählen Sie Land und Dokument.',
      'Verschieben Sie den Rahmen, bis Kopf und Schultern darin liegen.',
      'Klicken Sie auf „Bild zuschneiden“ und laden Sie das Foto herunter.',
    ],
    keywords: [
      'passbild größe',
      'passbild format',
      'passbild maße',
      'passfoto selber machen',
      'bewerbungsfoto zuschneiden',
      'passfoto',
    ],
    details: {
      heading: 'Wer welches Passbild nimmt',
      note: 'Im Dezember 2026 auf den Seiten der Ämter und Kassen gelesen. „Größen nach Land“ über dem Werkzeug führt zu den anderen Ländern und Regionen.',
      items: [
        {
          name: 'Personalausweis, Reisepass, Aufenthaltstitel',
          text: 'Das Passbild-Format ist 35 x 45 mm. Seit dem 1. Mai 2025 muss es digital von einem registrierten Fotografen oder vom Terminal im Amt kommen.',
        },
        {
          name: 'Gesundheitskarte der Krankenkasse',
          text: 'Die AOK nennt 35 x 45 mm ohne Rand. Bei der Barmer dürfen Sie das Foto mit dem Handy machen. Fragen Sie Ihre eigene Kasse.',
        },
        {
          name: 'Führerschein',
          text: 'Üblich sind 35 x 45 mm. Ob Ihre Führerscheinstelle noch ein gedrucktes Foto nimmt, sagt sie Ihnen selbst. Eine bundesweite Seite dazu fanden wir nicht.',
        },
      ],
      next: {
        text: 'Reisen Sie in die USA? Dann hilft {page}.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: 'Kann ich ein Passfoto selber machen?',
        answer:
          'Für Personalausweis, Reisepass und Aufenthaltstitel nicht: Die Ämter nehmen seit dem 1. Mai 2025 nur digitale Fotos von registrierten Fotografen oder vom Terminal im Amt. Für viele andere Karten geht es.',
      },
      {
        question: 'Welche Passbild-Maße gelten in Pixeln?',
        answer:
          'Die Passbild-Größe 35 x 45 mm sind 413 x 531 Pixel bei 300 dpi. Genau so wird die Datei gespeichert.',
      },
      {
        question: 'Kann ich hier auch ein Bewerbungsfoto zuschneiden?',
        answer:
          'Ja. Dafür gibt es keine Vorschrift. Wählen Sie eine Größe wie 4 x 6 cm, oder tippen Sie unter „Weitere Optionen“ eigene Maße ein.',
      },
      {
        question: 'Wie drucke ich mehrere Passbilder auf ein Blatt?',
        answer:
          'Öffnen Sie unter dem Ergebnis „Druckbogen“ und wählen Sie 10 x 15 cm oder A4. Drucken Sie mit 100 %, sonst werden die Fotos zu klein.',
      },
      {
        question: 'Wird mein Passbild hochgeladen?',
        answer: 'Nein. Ihr Browser schneidet es zu, und es bleibt auf Ihrem Gerät.',
      },
    ],
    goodToKnow: [
      'Der Hintergrund bleibt, wie er ist. Stellen Sie sich vor eine helle, glatte Wand, mit Tageslicht von vorn.',
      'Zwei Linien zeigen bei manchen Dokumenten, wohin der Kopf gehört. Das Werkzeug sieht sich das Gesicht nicht an.',
      'Sie bekommen ein JPG ohne Angaben zu Ort und Kamera.',
    ],
  },
  'us-visa': {
    title: 'Visum-Foto USA 5 x 5 cm - online kostenlos zuschneiden',
    description:
      'Visum-Foto für die USA in 2 x 2 Zoll oder 600 x 600 Pixeln: Kopf zwischen die Linien setzen, Datei unter 240 KB speichern. Kostenlos im Browser.',
    h1: 'Foto für ein US-Visum zuschneiden',
    intro:
      'Das Foto für ein US-Visum ist quadratisch: 2 x 2 Zoll, also gut 5 x 5 cm. Schneiden Sie Ihres hier für den Ausdruck oder für das Formular DS-160 zu.',
    howTo: [
      'Fügen Sie ein Foto vor weißem Hintergrund hinzu.',
      'Setzen Sie den Kopf zwischen die beiden Linien.',
      'Klicken Sie auf „Bild zuschneiden“ und speichern Sie das JPG.',
    ],
    keywords: ['visum foto größe', 'visum foto selber machen', 'us visum foto', 'ds-160'],
    details: {
      heading: 'Größe und Datei für das Visum-Foto',
      note: 'Von den Fotoseiten des US-Außenministeriums und aus den Anleitungen des USCIS, Dezember 2026.',
      items: [
        {
          name: 'Auf Papier',
          text: '51 x 51 mm. Vom Kinn bis zur Oberkante des Kopfes sind es 25 bis 35 mm, der Hintergrund ist weiß oder fast weiß.',
        },
        {
          name: 'Im Formular DS-160',
          text: 'Ein quadratisches JPG mit 600 x 600 bis 1200 x 1200 Pixeln und höchstens 240 KB. Der Kopf nimmt 50 bis 69 % der Höhe ein.',
        },
        {
          name: 'Für die Green Card',
          text: 'Das Formular I-485 verlangt zwei gleiche Farbfotos in 2 x 2 Zoll auf dünnem, glänzendem Papier und ohne Retusche.',
        },
      ],
      next: {
        text: 'Für ein anderes Land oder Dokument sehen Sie hier nach: {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: 'Darf ich das Visum-Foto selber machen?',
        answer:
          'Über jedes Foto entscheidet die Botschaft oder das Konsulat. Diese Seite stellt nur Maße, Pixel und Dateigröße ein. Gesicht und Hintergrund beurteilt sie nicht.',
      },
      {
        question: 'Passt ein deutsches Passbild für das US-Visum?',
        answer:
          'Nein. Es misst 35 x 45 mm und ist nicht quadratisch. Nehmen Sie das ungeschnittene Original und schneiden Sie es hier neu zu.',
      },
      {
        question: 'Was tun, wenn das Formular die Datei ablehnt?',
        answer:
          'Wählen Sie als Dokument „Visum, Online-Antrag“. Das Foto wird dann mit 600 x 600 Pixeln und höchstens 240 KB gespeichert.',
      },
      {
        question: 'Wird das Foto für mein Visum hochgeladen?',
        answer: 'Nein. Alles geschieht in Ihrem Browser, und das Foto bleibt bei Ihnen.',
      },
    ],
    goodToKnow: [
      'Ein Foto mit weniger als 600 Pixeln muss vergrößert werden und wirkt unscharf. Nehmen Sie das Original aus der Kamera.',
      'Schalten Sie den Schönheitsfilter des Handys vorher aus.',
      'Für Papier setzt „Druckbogen“ unter dem Ergebnis sechs Fotos auf einen Abzug von 4 x 6 Zoll. Drucken Sie ihn mit 100 % und ohne Rand.',
    ],
  },
};
