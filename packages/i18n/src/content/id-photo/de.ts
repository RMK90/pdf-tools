import type { IdPhotoWords } from './types.ts';

export const de: IdPhotoWords = {
  documents: {
    passport: 'Reisepass',
    'passport-online': 'Reisepass, Online-Antrag',
    'id-card': 'Personalausweis',
    'id-card-online': 'Personalausweis, Online-Antrag',
    visa: 'Visum',
    'visa-online': 'Visum, Online-Antrag',
    'driving-licence': 'Führerschein',
    'driving-licence-online': 'Führerschein, Online-Antrag',
    'residence-permit': 'Aufenthaltstitel',
    citizenship: 'Staatsangehörigkeit',
    'health-card': 'Gesundheitskarte (Krankenkassenkarte)',
    'green-card': 'Green Card',
    'dv-lottery': 'Green-Card-Lotterie (DV)',
    'uscis-forms': 'Andere USCIS-Formulare',
    'pr-card': 'Karte für dauerhaften Aufenthalt',
    'pr-card-online': 'Daueraufenthaltskarte, online',
    'pan-photo': 'PAN-Foto, mit Zertifikat',
    'pan-signature': 'PAN-Unterschrift, mit Zertifikat',
    'pan-card': 'PAN-Karte, Papierantrag',
    'police-clearance': 'Führungszeugnis, FRRO',
    'carte-vitale': 'Carte Vitale (Gesundheitskarte)',
    'transport-card': 'Bus- oder Bahnkarte',
    'age-card': 'Altersnachweis',
    'usual-photo': 'Foto 3 x 4 (Formulare und Karten)',
    'work-card': 'Arbeitsbuch',
    infantil: 'Foto „infantil“',
    credencial: 'Foto „credencial“',
    'military-card': 'Militärausweis',
    absher: 'Absher, Online-Antrag',
    'work-permit': 'Arbeitserlaubnis',
    'emirates-id': 'Emirates ID',
    dni: 'DNI (Personalausweis)',
    'nie-tie': 'NIE oder TIE',
  },
  notices: {
    'ca-passport':
      'Das kanadische Passamt nimmt keine selbst gemachten Fotos: Ein Fotograf muss sie aufnehmen. Für andere Karten und Formulare können Sie Ihr Foto verwenden.',
    'de-documents':
      'Die Ämter nehmen nur digitale Fotos von registrierten Fotografen oder vom Terminal im Amt. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.',
    'fr-documents':
      'Französische Ämter nehmen nur Fotos von einem Fotografen oder aus einer autorisierten Kabine. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.',
    'fr-licence':
      'Der Online-Antrag nimmt ein Foto mit Code von einem Fotografen oder aus einer autorisierten Kabine. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.',
    'fr-vitale':
      'Die Krankenversicherung verlangt ein Foto vom Fotografen oder aus einer autorisierten Kabine. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.',
    'br-passport':
      'Die brasilianische Bundespolizei nimmt das Passfoto am Schalter auf. Nur Kinder unter 5 Jahren bringen eines mit, 5 x 7 cm vor weißem Hintergrund.',
  },
  visas: { 'us-visa': 'US-Visum', schengen: 'Schengen-Visum' },
  tool: {
    country: 'Land',
    document: 'Dokument',
    searched: 'Oft gesucht',
    everyCountry: 'Alle Länder und Regionen',
    alternates: 'Jede Stelle kann eine andere Größe verlangen. Sehen Sie in Ihrem Formular nach.',
    otherSize: 'Andere Größe',
    sizes: 'Oder eine Größe',
    mm: '{size} mm',
    cm: '{size} cm',
    inch: '{size} Zoll',
    pixels: '{pixels} Pixel',
    atDpi: '{pixels} Pixel bei {dpi} dpi',
    asked: 'Diese Größe verlangt die Behörde oder Kasse.',
    usual: 'Diese Größe wird meist verlangt. Fragen Sie bei der Stelle nach.',
    hintLines: 'Verschieben Sie den Rahmen, bis der Kopf zwischen den Linien liegt.',
    hintPlain: 'Verschieben Sie den Rahmen auf den Teil, der bleiben soll.',
    top: 'Oberkante des Kopfes',
    chin: 'Kinn',
    least: 'Dateigröße ab (KB)',
    most: 'Dateigröße bis (KB)',
    form: 'Aus meinem Formular',
    formHint: 'Geben Sie die Zahlen aus Ihrem Formular oder Ihrer Ausschreibung ein.',
    unit: 'Einheit',
    unitPixels: 'Pixel',
    unitCm: 'Zentimeter',
    width: 'Breite',
    height: 'Höhe',
    signature: 'Es ist eine Unterschrift',
    within: 'Die Datei hat {size} und liegt in Ihren Grenzen.',
    tooSmall: 'Die Datei hat nur {size}. Bei {pixels} Pixeln kann sie nicht größer werden.',
    tooLarge: 'Die Datei hat noch {size}. Bei {pixels} Pixeln kann sie nicht kleiner werden.',
    sheet: 'Druckbogen',
    paper: 'Papier',
    paperInch: '4 × 6 Zoll',
    paperPhoto: '10 × 15 cm',
    paperA4: 'A4',
    fileType: 'Datei',
    sheetCount: 'Fotos auf dem Bogen: {count}',
    sheetHint: 'Drucken Sie mit 100 %, ohne „An Seite anpassen“.',
    sheetSave: 'Druckbogen herunterladen',
  },
  tables: {
    byCountry: 'Größen nach Land',
    other: 'Weitere Dokumente',
    others: 'Weitere Länder und Regionen',
    newTab: 'öffnet einen neuen Tab',
    marks: 'Was die Zeichen bedeuten',
    grades: {
      A: 'Ohne Zeichen: Wir haben die Größe auf einer Seite oder in einem Dokument der Stelle selbst gelesen.',
      B: '† Sie stammt aus einem amtlichen Dokument, das wir nur in Suchergebnissen gesehen haben oder das jemand für uns gelesen hat.',
      C: '* Diese Größe wird meist verlangt, sagt eine Firma, die Fotos verkauft. Fragen Sie vor dem Drucken bei der Stelle nach.',
    },
    caption:
      'Fotogrößen für Reisepass, Personalausweis und Visum, Breite mal Höhe. Die Pixel gelten bei 300 dpi.',
    captionOther:
      'Fotogrößen für weitere Dokumente, Breite mal Höhe. Die Pixel gelten bei 300 dpi.',
    source: 'Quelle, {date}',
    checked:
      'Die Liste wurde zuletzt am {date} durchgesehen. Größen ohne * haben einen Link zur Quelle, mit dem Tag, an dem sie gelesen wurde.',
    jump: 'Zu einem Land springen',
    filter: {
      label: 'Land oder Dokument suchen',
      placeholder: 'Zum Beispiel „Indien“ oder „Führerschein“',
      found: 'Treffer: {count}',
      none: 'Nichts gefunden. Versuchen Sie den Namen eines Landes.',
    },
    country: 'Land',
    passport: 'Reisepass',
    idCard: 'Personalausweis',
    visa: 'Visum',
    document: 'Dokument',
    size: 'Größe',
  },
  page: {
    title: 'Passbild-Größe nach Land - mm und Pixel',
    description:
      'Passbild-Größen für Pass, Ausweis und Visum nach Land, in mm, cm, Zoll und Pixeln, mit amtlicher Quelle, wo es eine gibt. Kostenlos zuschneiden.',
    h1: 'Passbild-Größen für Pass, Ausweis und Visum nach Land',
    intro:
      'In Deutschland, Österreich, der Schweiz und den meisten anderen Ländern ist ein Passbild 35 x 45 mm groß. Das sind 413 x 531 Pixel bei 300 dpi. Für ein US-Visum sind es 2 x 2 Zoll oder 600 x 600 Pixel. Wählen Sie eine Größe in der Tabelle, und das Werkzeug öffnet sich damit.',
    howTo: [],
    faq: [
      {
        question: 'Wie groß ist ein Passbild in cm, Zoll und Pixeln?',
        answer:
          '35 x 45 mm sind 3,5 x 4,5 cm, etwa 1,4 x 1,8 Zoll oder 413 x 531 Pixel bei 300 dpi.',
      },
      {
        question: 'Passt ein Foto für Reisepass und Visum?',
        answer:
          'Nur wenn beide Größen gleich sind. Der deutsche Reisepass und das Schengen-Visum verlangen 35 x 45 mm. Für ein US-Visum brauchen Sie ein anderes Foto mit 2 x 2 Zoll.',
      },
      {
        question: 'Welche Größe hat das Foto für ein US-Visum?',
        answer:
          'Auf Papier 2 x 2 Zoll, also etwa 5 x 5 cm. Zum Hochladen ist es quadratisch und hat 600 x 600 bis 1200 x 1200 Pixel.',
      },
      {
        question: 'Welche Größe hat das Foto für ein Visum nach Indien, Thailand oder Vietnam?',
        answer:
          'Für Indien sind 2 x 2 Zoll üblich. Für Thailand und Vietnam nennt unsere Liste mehrere Größen, darunter 4 x 6 cm. Die Angaben kommen von einer Firma, die Fotos verkauft: Fragen Sie beim Konsulat nach.',
      },
      {
        question: 'Welche Fotogröße gilt für Führerschein und Gesundheitskarte?',
        answer:
          'Für beide sind es 35 x 45 mm. Bei der Gesundheitskarte nennt die AOK diese Größe selbst. Beim Führerschein ist sie üblich.',
      },
    ],
    goodToKnow: [],
  },
};
