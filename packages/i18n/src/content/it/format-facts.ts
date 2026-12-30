import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from '../measured/index.ts';

const names = {
  size: 'Dimensione del file',
  quality: 'Qualità',
  clear: 'Parti trasparenti',
  when: 'Adatto a',
} as const;

const own = (
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names.size, text: size },
      { name: names.quality, text: quality },
      { name: names.clear, text: clear },
      { name: names.when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote = `Misurato con una foto di prova da ${photoText('it').megapixels} megapixel, salvata in ogni formato.`;
const pageNote =
  'Misurato con due pagine A4 di prova, una scritta al computer e una scansionata a colori.';
const imagesUploaded = {
  question: 'Le mie immagini vengono caricate su un server?',
  answer: 'No. Il PDF viene creato sul tuo dispositivo.',
} as const;
const fileUploaded = {
  question: 'Il mio file viene caricato su un server?',
  answer: 'No. Le immagini vengono create sul tuo dispositivo.',
} as const;

const photo = {
  jpg: formatOf('it', 'jpg'),
  png: formatOf('it', 'png'),
  webp: formatOf('it', 'webp'),
};
const page = (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
  pagePicture('it', kind, format, dpi);

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', OwnText>> = {
  jpg: own(
    "Converti JPG in PDF senza perdere qualità. Metti più foto in un solo file, nell'ordine che vuoi. Gratis, senza registrazione e senza caricare nulla.",
    'Il JPG dentro un PDF',
    photoNote,
    [
      `Il PDF occupa quanto le sue immagini: un JPG di ${photo.jpg.file} ha dato un PDF di ${photo.jpg.pdf}.`,
      "Non si perde nulla. Un PDF può contenere un JPG esattamente come l'ha salvato la fotocamera.",
      "Il JPG non ne ha. Sono diventate bianche o nere quando l'immagine è stata salvata in JPG.",
      'Foto, e fogli fotografati con il telefono.',
    ],
    { text: 'Schermate e disegni hanno bordi più netti in questo formato: {page}', variant: 'png' },
    [
      {
        question: 'Come evito che un PDF con molti JPG diventi enorme?',
        answer:
          'Prima crea il PDF a piena qualità, poi comprimilo alla dimensione che scegli. Così tutte le immagini si riducono insieme e si somigliano.',
      },
      {
        question: 'JPEG e JPG sono la stessa cosa?',
        answer:
          'Sì. I sistemi più vecchi permettevano solo tre lettere alla fine del nome, e sono rimaste entrambe le forme.',
      },
      imagesUploaded,
    ],
    [
      'Le foto vengono raddrizzate, comunque tenessi il telefono.',
      'La posizione, la data e i dati della fotocamera non vengono salvati nel PDF.',
      'JPG, PNG e altri formati possono stare nello stesso PDF.',
    ],
  ),
  png: own(
    "Converti PNG in PDF con ogni pixel e ogni parte trasparente al suo posto. Più immagini in un solo file, nell'ordine che vuoi. Gratis.",
    'Il PNG dentro un PDF',
    photoNote,
    [
      `Grande con le foto: la nostra occupava ${photo.png.file} in PNG e ${photo.png.pdf} nel PDF, ma ${photo.jpg.file} in JPG. Schermate e disegni semplici occupano poco.`,
      'Ogni pixel resta esatto, quindi linee sottili e lettere sono pulite.',
      'Restano trasparenti. Su una pagina vuota, lì vedi il bianco.',
      'Schermate, schemi, loghi e firme con lo sfondo trasparente.',
    ],
    { text: 'Per le foto, questo formato dà file molto più piccoli: {page}', variant: 'jpg' },
    [
      {
        question: 'Il mio PDF con immagini PNG è enorme. Che cosa faccio?',
        answer: `Salva le foto in JPG e ricomincia: alla nostra bastavano ${photo.jpg.file} invece di ${photo.png.file}. Oppure comprimi il PDF, che lo fa per te.`,
      },
      {
        question: 'Nel PDF le schermate si leggono bene?',
        answer:
          "Sì, nitide come sul tuo schermo. Se sono lunghe, lascia il formato “Come l'immagine”, perché l'A4 le rimpicciolisce per farle stare.",
      },
      imagesUploaded,
    ],
    [
      'Le parti trasparenti di un logo o di una firma restano trasparenti dentro il PDF.',
      'Puoi mescolare PNG, JPG, WebP, GIF e BMP in un solo PDF.',
    ],
  ),
  webp: own(
    "Converti WebP in PDF, così le immagini salvate da un sito si aprono ovunque. Mettine tante in un solo file, nell'ordine che vuoi. Gratis.",
    'Il WebP dentro un PDF',
    photoNote,
    [
      `Il PDF occupa più dell'immagine: un WebP di ${photo.webp.file} è diventato un PDF di ${photo.webp.pdf}, perché un PDF non può contenere un WebP così com'è.`,
      'Le foto si salvano di nuovo in JPG ad alta qualità, e non dovresti notare differenze. Un WebP senza perdita mantiene ogni pixel.',
      'Restano trasparenti.',
      'Immagini di un sito, per chi ha bisogno di un file che si apra ovunque.',
    ],
    {
      text: 'Hai la stessa immagine in questo formato? Usala, perché entra senza cambiare: {page}',
      variant: 'jpg',
    },
    [
      {
        question: 'Perché la mia immagine è in WebP?',
        answer:
          "I siti lo usano perché le pagine si aprano prima. Quando salvi un'immagine ottieni il file della pagina, e molti programmi per documenti e stampa non lo aprono.",
      },
      {
        question: 'Posso mescolare WebP e altre immagini in un PDF?',
        answer: 'Sì. Aggiungi insieme WebP, JPG, PNG, GIF e BMP. Ogni immagine ha una pagina sua.',
      },
      imagesUploaded,
    ],
    [
      'Di un WebP animato si usa solo il primo fotogramma.',
      "Le foto WebP molto grandi possono perdere un po' di risoluzione su un telefono.",
      'Per stampare un WebP, prima convertilo in PDF. Quasi tutte le stampanti accettano i PDF.',
    ],
  ),
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', OwnText>> = {
  jpg: own(
    "Converti PDF in JPG ad alta qualità: un'immagine di ogni pagina, o solo di quelle che scegli. Gratis, senza registrazione e senza caricare nulla.",
    'Immagini JPG delle tue pagine',
    pageNote,
    [
      `Una pagina scansionata a 150 dpi occupava ${page('scan', 'jpg', 150).size}, contro ${page('scan', 'png', 150).size} in PNG. Una scritta al computer, ${page('typed', 'jpg', 150).size}, contro ${page('typed', 'png', 150).size}.`,
      'Alta, ma non esatta. Ingrandendo molto vedi un leggero alone intorno alle lettere.',
      'Nessuna. Le pagine hanno lo sfondo bianco.',
      'Pagine con foto, scansioni, e qualsiasi chat o sito che non accetta un PDF.',
    ],
    { text: "Per pagine di testo e disegni, confronta l'altro formato: {page}", variant: 'png' },
    [
      {
        question: 'Quanto occupa una pagina in JPG?',
        answer: `La nostra pagina scansionata occupava ${page('scan', 'jpg', 72).size} a 72 dpi, ${page('scan', 'jpg', 150).size} a 150 e ${page('scan', 'jpg', 300).size} a 300. A 150 dpi, una pagina A4 ha ${page('scan', 'jpg', 150).pixels} pixel.`,
      },
      {
        question: 'Posso rimettere i JPG in un PDF?',
        answer:
          "Sì, con “Convertire immagini in PDF”. Le pagine si vedono uguali, ma il testo non si può più selezionare né cercare, quindi conserva l'originale.",
      },
      fileUploaded,
    ],
    [
      'Una pagina dà un JPG. Se sono tante arrivano in uno ZIP, numerate in ordine.',
      "I link, i campi modulo e il testo ricercabile non fanno parte di un'immagine.",
    ],
  ),
  png: own(
    'Salva le pagine di un PDF in PNG, con testo e linee esatti: tutte, o solo quelle che scegli. Gratis, senza registrazione e senza caricare nulla.',
    'Immagini PNG delle tue pagine',
    pageNote,
    [
      `Piccola con il testo, grande con le scansioni. A 300 dpi la nostra pagina di testo occupava ${page('typed', 'png', 300).size} e quella scansionata ${page('scan', 'png', 300).size}.`,
      "Esatta. Salvare di nuovo l'immagine non cambia nulla.",
      'Nessuna. Le pagine sono disegnate sul bianco, quindi sembrano carta su qualsiasi sfondo.',
      'Testo, tabelle, grafici e planimetrie, e immagini che vuoi ancora modificare.',
    ],
    { text: 'Per scansioni e foto, questo occupa molto meno: {page}', variant: 'jpg' },
    [
      {
        question: 'Quale risoluzione scelgo per il PNG?',
        answer: `150 dpi per presentazioni e siti (${page('typed', 'png', 150).pixels} pixel per una pagina A4), 300 dpi per stampare o ritagliare dettagli (${page('typed', 'png', 300).pixels} pixel).`,
      },
      {
        question: 'Il PNG è mai meglio per una scansione?',
        answer: `Solo se vuoi modificarla o farne riconoscere il testo. Si vede come un JPG, con ${page('scan', 'png', 150).size} invece di ${page('scan', 'jpg', 150).size} per una pagina a 150 dpi.`,
      },
      fileUploaded,
    ],
    [
      'Le lettere vengono ridisegnate alla risoluzione che scegli, quindi il testo scritto al computer è sempre nitido.',
      'Una pagina dà un PNG. Se sono tante arrivano in uno ZIP.',
    ],
  ),
};
