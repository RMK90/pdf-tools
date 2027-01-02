import type { HomeWords } from './types.ts';

export const home: HomeWords = {
  groups: {
    sign: 'Bearbeiten und unterschreiben',
    convert: 'Umwandeln',
    organise: 'Seiten ordnen',
    protect: 'Datenschutz',
    edit: 'Nummern und Zeichen',
    optimise: 'Komprimieren',
    images: 'Bilder',
    files: 'Dateien',
  },
  intro:
    'PDF-Dateien kostenlos bearbeiten, umwandeln, unterschreiben und schützen. Ohne Konto, und Ihre Dokumente gehen nie an Dritte.',
  ticks: {
    device: 'Dateien bleiben auf Ihrem Gerät',
    tested: 'Getestet: sendet nichts',
    source: 'Offener Quellcode',
  },
  card: {
    title: 'Datei öffnen',
    text: 'Eine PDF öffnet sich im Editor. Bei einem Scan, einem Bild oder einer ZIP-Datei wählen Sie, was Sie tun möchten.',
    uploads: 'Nichts wird hochgeladen.',
    all: 'Alle Tools ansehen',
  },
  open: {
    drop: 'Hier irgendwo ablegen',
    question: 'Was möchten Sie tun?',
    another: 'Andere Datei auswählen',
    scan: 'Gescannte PDF',
    image: 'Bild',
    archive: 'ZIP-Datei',
    files: { one: '{count} Datei', other: '{count} Dateien' },
    unknown: 'Kein anderes Tool hier öffnet diese Art von Datei.',
    mixed: 'Kein anderes Tool hier nimmt diese Dateien zusammen an.',
    empty: 'Diese Datei ist leer.',
    folder: 'Das ist ein Ordner. Wählen Sie stattdessen die Dateien darin aus.',
    damaged: 'Diese Datei ist beschädigt. Vielleicht lassen sich einige Seiten retten.',
    tooLarge: 'Das ist zu groß, um es hier zu öffnen. Die Grenze liegt bei {limit}.',
    notLoaded:
      'Die Datei konnte nicht geöffnet werden. Prüfen Sie Ihre Verbindung und versuchen Sie es noch einmal.',
    again: 'Bei {tools} wählen Sie die Datei noch einmal aus, sobald die Sprache geladen ist.',
  },
  measured: {
    title: 'An öffentlichen Dateien gemessen',
    how: 'So testen wir',
    word: { figure: 'Behält das Layout', on: 'an 55 öffentlichen Dateien geprüft' },
    arabic: {
      figure: '62 % → 91 %',
      on: 'der Wörter in Chrome richtig kopiert, auf je einer Seite von neun arabischen PDFs',
    },
    hidden: { figure: '14 von 56', on: 'öffentlichen PDFs hatten versteckten Text' },
    ocr: { figure: '7 Sprachen', on: 'Deutsch und sechs weitere' },
  },
  star: 'Mit dem Stern bleibt ein Tool oben.',
  source: { title: 'Offener Quellcode', text: 'Jeder kann den Code lesen.' },
  languages: { title: 'Sieben Sprachen', text: 'Die meisten Tools in allen sieben.' },
  search: {
    pdfTo: 'PDF auf {size} komprimieren',
    imageTo: 'Bild auf {size} verkleinern',
    none: 'Kein Tool gefunden',
    noneText: 'Versuchen Sie ein anderes Wort, etwa „zusammenfügen“ oder „unterschreiben“.',
    found: {
      one: '{count} Treffer. Mit den Pfeiltasten auswählen, mit Enter öffnen.',
      other: '{count} Treffer. Mit den Pfeiltasten auswählen, mit Enter öffnen.',
    },
  },
};
