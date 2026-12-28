import type { IdPhotoWords } from './types.ts';

export const it: IdPhotoWords = {
  documents: {
    passport: 'Passaporto',
    'passport-online': 'Passaporto, richiesta online',
    'id-card': "Carta d'identità (CIE)",
    'id-card-online': "Carta d'identità, richiesta online",
    visa: 'Visto',
    'visa-online': 'Visto, richiesta online',
    'driving-licence': 'Patente',
    'driving-licence-online': 'Patente, richiesta online',
    'residence-permit': 'Permesso di soggiorno',
    citizenship: 'Cittadinanza',
    'health-card': 'Tessera sanitaria',
    'green-card': 'Green card',
    'dv-lottery': 'Lotteria dei visti (DV)',
    'uscis-forms': 'Altri moduli USCIS',
    'pr-card': 'Carta di residente permanente',
    'pr-card-online': 'Residente permanente, online',
    'pan-photo': 'Foto PAN, certificato digitale',
    'pan-signature': 'Firma PAN, certificato digitale',
    'pan-card': 'Carta PAN, modulo cartaceo',
    'police-clearance': 'Certificato di polizia, FRRO',
    'carte-vitale': 'Carte Vitale (tessera sanitaria)',
    'transport-card': 'Tessera dei trasporti',
    'age-card': "Tessera per provare l'età",
    'usual-photo': 'Foto 3 x 4 (moduli e tessere)',
    'work-card': 'Libretto di lavoro',
    infantil: 'Foto “infantil”',
    credencial: 'Foto “credencial”',
    'military-card': 'Tessera militare',
    absher: 'Absher, richiesta online',
    'work-permit': 'Permesso di lavoro',
    'emirates-id': 'Emirates ID',
    dni: "DNI (carta d'identità)",
    'nie-tie': 'NIE o TIE',
  },
  notices: {
    'ca-passport':
      "L'ufficio passaporti del Canada non prende foto fatte in casa: deve scattarle un fotografo. La tua foto va bene per altre tessere e moduli.",
    'de-documents':
      'Gli uffici tedeschi prendono solo foto digitali di un fotografo registrato o del loro terminale. La tua foto va bene per altre tessere e candidature.',
    'fr-documents':
      'Gli uffici francesi prendono solo foto di un fotografo professionista o di una cabina autorizzata. La tua foto va bene per altre tessere e candidature.',
    'fr-licence':
      'La richiesta online usa una foto con codice, di un fotografo o di una cabina autorizzata. La tua foto va bene per altre tessere e candidature.',
    'fr-vitale':
      "L'assicurazione sanitaria chiede una foto di un professionista o di una cabina autorizzata. La tua foto va bene per altre tessere e candidature.",
    'br-passport':
      'La polizia federale del Brasile scatta la foto del passaporto allo sportello. Solo i bambini sotto i 5 anni ne portano una, 5 × 7 cm su sfondo bianco.',
  },
  visas: { 'us-visa': 'Visto USA', schengen: 'Visto Schengen' },
  tool: {
    country: 'Paese',
    document: 'Documento',
    searched: 'I più cercati',
    everyCountry: 'Tutti i paesi e le regioni',
    alternates: 'Ogni ufficio può chiedere una misura diversa: guarda il tuo modulo.',
    otherSize: 'Altra misura',
    sizes: 'Oppure una misura',
    mm: '{size} mm',
    cm: '{size} cm',
    inch: '{size} pollici',
    pixels: '{pixels} pixel',
    atDpi: '{pixels} pixel a {dpi} dpi',
    asked: "La misura che chiede l'ufficio.",
    usual: "La misura chiesta di solito. Controlla con l'ufficio.",
    hintLines: 'Sposta la cornice finché la testa sta tra le linee.',
    hintPlain: 'Sposta la cornice sulla parte da tenere.',
    top: 'Sommità della testa',
    chin: 'Mento',
    least: 'Peso del file da (KB)',
    most: 'Peso del file fino a (KB)',
    form: 'Dal mio modulo',
    formHint: 'Scrivi i numeri del tuo modulo o bando.',
    unit: 'Unità',
    unitPixels: 'Pixel',
    unitCm: 'Centimetri',
    width: 'Larghezza',
    height: 'Altezza',
    signature: 'È una firma',
    within: 'Il file pesa {size}, dentro i tuoi limiti.',
    tooSmall: 'Il file pesa solo {size}. Con {pixels} pixel non può pesare di più.',
    tooLarge: 'Il file pesa ancora {size}. Con {pixels} pixel non può pesare di meno.',
    sheet: 'Foglio da stampare',
    paper: 'Carta',
    paperInch: '4 × 6 pollici',
    paperPhoto: '10 × 15 cm',
    paperA4: 'A4',
    fileType: 'File',
    sheetCount: 'Foto sul foglio: {count}',
    sheetHint: 'Stampa al 100%, senza “adatta alla pagina”.',
    sheetSave: 'Scarica il foglio',
  },
  tables: {
    byCountry: 'Misure per paese',
    other: 'Altri documenti',
    others: 'Altri paesi e regioni',
    newTab: 'si apre in una nuova scheda',
    marks: 'Che cosa vogliono dire i segni',
    grades: {
      A: "Senza segno: abbiamo letto la misura su una pagina o in un documento dell'autorità stessa.",
      B: '† Viene da un documento ufficiale che abbiamo visto solo nei risultati di ricerca o che qualcun altro ha letto per noi.',
      C: "* È la misura chiesta di solito, secondo un'azienda che vende foto. Controlla con l'ufficio prima di stampare.",
    },
    caption:
      "Misure della foto per passaporto, carta d'identità e visto, larghezza per altezza. I pixel sono a 300 dpi.",
    captionOther:
      'Misure della foto per altri documenti, larghezza per altezza. I pixel sono a 300 dpi.',
    source: 'Fonte, {date}',
    checked:
      "Abbiamo controllato l'elenco l'ultima volta il {date}. Le misure senza * hanno un link alla fonte, con il giorno in cui è stata letta.",
    jump: 'Vai a un paese',
    filter: {
      label: 'Cerca un paese o un documento',
      placeholder: 'Prova “India” o “patente”',
      found: 'Risultati: {count}',
      none: 'Nessun risultato. Prova con il nome di un paese.',
    },
    country: 'Paese',
    passport: 'Passaporto',
    idCard: "Carta d'identità",
    visa: 'Visto',
    document: 'Documento',
    size: 'Misura',
  },
  page: {
    title: 'Misure fototessera per paese - mm e pixel',
    description:
      "Misure della fototessera per passaporto, carta d'identità e visto per paese, in mm, cm, pollici e pixel, con la fonte ufficiale se c'è. Ritaglio gratis.",
    h1: 'Misure della fototessera per passaporto, documenti e visto',
    intro:
      'In Italia e nella maggior parte dei paesi la fototessera misura 35 x 45 mm, cioè 413 x 531 pixel a 300 dpi. Per il visto americano servono 2 x 2 pollici, cioè 600 x 600 pixel. Scegli una misura nella tabella e lo strumento si apre con quella.',
    howTo: [],
    faq: [
      {
        question: 'Quanto misura una fototessera in cm, pollici e pixel?',
        answer:
          '35 x 45 mm sono 3,5 x 4,5 cm, circa 1,4 x 1,8 pollici, oppure 413 x 531 pixel a 300 dpi.',
      },
      {
        question: 'La stessa foto va bene per il passaporto e per il visto?',
        answer:
          'Solo se le due misure sono uguali. Il passaporto italiano e il visto Schengen chiedono 35 x 45 mm. Per il visto americano serve una foto diversa, di 2 x 2 pollici.',
      },
      {
        question: 'Quanto misura la foto per il visto USA?',
        answer:
          "Su carta 2 x 2 pollici, circa 5 x 5 cm. Per l'invio online è quadrata, da 600 x 600 a 1200 x 1200 pixel.",
      },
      {
        question: "Che misura ha la foto per il visto per l'India o l'Egitto?",
        answer:
          "Per l'India di solito 2 x 2 pollici. Per l'Egitto 4 x 6 cm oppure 2 x 2 pollici. Lo dice un'azienda che vende foto: chiedi conferma al consolato.",
      },
      {
        question: "La foto è la stessa per carta d'identità, passaporto e patente?",
        answer:
          "Sì, 35 x 45 mm. Per passaporto e carta d'identità lo dicono la Polizia di Stato e il Ministero. Per la patente è la misura chiesta di solito.",
      },
    ],
    goodToKnow: [],
  },
};
