import { documentsAt, photoText } from '../measured/index.ts';
import type { Details, Question } from '../types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('it', '2mb').dpi('scan', 1);

const textOf = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Che cosa ci sta in ${size}`,
    note: `Misurato sui nostri file di prova, con scansioni a ${scanDpi} dpi e foto da ${photoText('it').megapixels} megapixel. Con i tuoi può cambiare.`,
    items: [
      { name: 'Documenti scritti al computer', text: typed },
      { name: 'Scansioni a colori', text: scans },
      { name: 'Foto del telefono, una per pagina', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    {
      question: 'Il mio file viene caricato su un server?',
      answer: 'No. Viene compresso sul tuo dispositivo.',
    },
  ],
  goodToKnow,
});

function at100kb(): OwnText {
  const at = documentsAt('it', '100kb');
  return textOf(
    '100 KB',
    'Comprimi un PDF a 100 KB o meno, per un modulo con un limite stretto. Di solito ci sta una pagina scansionata o una lettera. Gratis.',
    [
      `10 pagine di testo occupavano ${at.fits('typed', 10)} e non è servito cambiarle. 50 pagine sono arrivate a ${at.misses('typed', 50)} solo di lettere e caratteri, che non si riducono.`,
      `Una pagina ci sta appena: ${at.fits('scan', 1)} a ${at.dpi('scan', 1)} dpi, poco nitida ma leggibile. Due pagine si sono fermate a ${at.misses('scan', 2)}.`,
      `Una foto ci sta a ${at.dpi('photos', 1)} dpi, due a ${at.dpi('photos', 2)}. Cinque no: sono rimaste a ${at.misses('photos', 5)}.`,
    ],
    {
      text: 'Hai due pagine scansionate? Ci stanno nella dimensione successiva: {page}',
      variant: '200kb',
    },
    [
      [
        'Perché la mia scansione di due pagine non scende sotto i 100 KB?',
        `Una pagina scansionata è una sola grande immagine, e la nostra richiedeva circa ${at.leastPage('scan')} anche alla risoluzione minima. Togli una pagina, o scansiona di nuovo in bianco e nero.`,
      ],
      [
        'Una scansione così piccola si legge ancora?',
        'I titoli e il testo normale sì. Note a piè di pagina e timbri possono perdersi, quindi controlla la prima pagina prima di inviarla.',
      ],
    ],
    "Il testo scritto al computer resta nitido con qualsiasi dimensione, perché non è un'immagine.",
    'Le scansioni in bianco e nero occupano molto meno di quelle a colori già in partenza.',
  );
}

function at200kb(): OwnText {
  const at = documentsAt('it', '200kb');
  return textOf(
    '200 KB',
    "Riduci un PDF a 200 KB o meno, per un certificato o una carta d'identità in un modulo online. Una pagina scansionata di solito resta chiara. Gratis.",
    [
      `Una relazione di 50 pagine occupa ${at.fits('typed', 50)} con i suoi caratteri, quindi non va cambiata. 200 pagine sono troppe, con ${at.misses('typed', 200)}.`,
      `Una sola pagina resta a ${at.dpi('scan', 1)} dpi e si vede bene sullo schermo. Due scendono a ${at.dpi('scan', 2)}. Cinque si sono fermate a ${at.misses('scan', 5)}.`,
      `Una sola foto resta a ${at.dpi('photos', 1)} dpi, due scendono a ${at.dpi('photos', 2)} e cinque ci stanno appena a ${at.dpi('photos', 5)}. Dieci sono rimaste a ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Due pagine scansionate con caratteri piccoli si leggono meglio con più spazio: {page}',
      variant: '300kb',
    },
    [
      [
        "Bastano 200 KB per un certificato o una carta d'identità?",
        `Sì, per una pagina a colori: la nostra è arrivata a ${at.fits('scan', 1)}. Metti i due lati del documento sulla stessa pagina prima di scansionarla.`,
      ],
      [
        'Ho cinque pagine scansionate. Che cosa posso fare?',
        'Invia solo le pagine che ti chiedono, dividile in due file, o scansionale di nuovo in bianco e nero.',
      ],
    ],
    'Ogni pagina in più aggiunge al file anche il foglio, e il foglio occupa più delle parole.',
    `Le immagini non scendono mai sotto i ${at.dpi('scan', 2)} dpi, quindi una scansione lunga può restare sopra il limite.`,
  );
}

function at300kb(): OwnText {
  const at = documentsAt('it', '300kb');
  return textOf(
    '300 KB',
    'Porta un PDF a 300 KB o meno, per un modulo che limita la dimensione. Una o due pagine scansionate di solito si leggono bene. Gratis.',
    [
      `Lettere, contratti e relazioni non cambiano: 50 pagine occupavano ${at.fits('typed', 50)}. 200 pagine sono rimaste a ${at.misses('typed', 200)}.`,
      `Una pagina a ${at.dpi('scan', 1)} dpi somiglia molto al foglio, e due si dividono lo spazio a ${at.dpi('scan', 2)}. Il limite è di circa ${at.most('scan')} pagine.`,
      `Due foto mantengono ${at.dpi('photos', 2)} dpi e cinque ne mantengono ${at.dpi('photos', 5)}. Dieci sono troppe, con ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Cinque pagine scansionate ci stanno nella dimensione successiva: {page}',
      variant: '500kb',
    },
    [
      [
        'Perché il mio risultato è molto sotto i 300 KB?',
        `La qualità delle immagini scende a gradini fissi, e ottieni quello migliore che ci sta. Le nostre cinque foto sono finite a ${at.fits('photos', 5)}, perché un gradino in più era troppo.`,
      ],
      [
        'Invio due pagine scansionate in un solo file?',
        `In due file sono più nitide. Da sola, la nostra pagina ha mantenuto ${at.dpi('scan', 1)} dpi. Insieme a un'altra, ognuna ne ha mantenuti ${at.dpi('scan', 2)}.`,
      ],
    ],
    '300 KB sono un massimo, non una dimensione da riempire.',
    `Cinque pagine scansionate non ci sono state, con ${at.misses('scan', 5)}, quindi togli quelle che non ti servono.`,
  );
}

function at500kb(): OwnText {
  const at = documentsAt('it', '500kb');
  return textOf(
    '500 KB',
    'Comprimi il tuo PDF a 500 KB o meno, per una domanda con qualche pagina scansionata. Ottieni la migliore qualità possibile. Gratis e senza caricare nulla.',
    [
      `Ci sta un libro intero. Le nostre 200 pagine occupavano ${at.fits('typed', 200)} con i caratteri, e non è servito cambiarle.`,
      `Una pagina mantiene ${at.dpi('scan', 1)} dpi, due ne mantengono ${at.dpi('scan', 2)} e cinque ci stanno appena a ${at.dpi('scan', 5)}. Dieci erano ancora a ${at.misses('scan', 10)}.`,
      `Cinque foto lo riempiono a ${at.dpi('photos', 5)} dpi. Dieci ci stanno a ${at.dpi('photos', 10)}, bene per guardarle ma non per stamparle.`,
    ],
    { text: 'Per dieci pagine scansionate, usa questa: {page}', variant: '1mb' },
    [
      [
        'Posso ancora stampare la scansione?',
        `Una sola pagina sì: a ${at.dpi('scan', 1)} dpi le lettere hanno bordi puliti sulla carta. Cinque pagine risultano sfocate, quindi conserva l'originale.`,
      ],
      [
        'Quante pagine di un contratto stanno in 500 KB?',
        `200, se è stato salvato da un programma di scrittura, ma solo circa ${at.most('scan')} se è stato scansionato a colori.`,
      ],
    ],
    'Per un contratto firmato, tieni il file di testo e aggiungi come scansione solo la pagina con la firma. Così risparmi quasi tutto lo spazio.',
    `Due pagine scansionate a ${at.dpi('scan', 2)} dpi si leggono bene sullo schermo.`,
  );
}

function at1mb(): OwnText {
  const at = documentsAt('it', '1mb');
  return textOf(
    '1 MB',
    'Riduci il tuo PDF a 1 MB o meno, per mettere più documenti in un solo invio. Circa cinque pagine scansionate di solito restano chiare. Gratis.',
    [
      `Quasi mai un problema: 200 pagine ne hanno occupato meno della metà. Solo 1000 pagine di puro testo l'hanno superato, con ${at.misses('typed', 1000)}.`,
      `Una pagina mantiene ${at.dpi('scan', 1)} dpi, cinque ne mantengono ${at.dpi('scan', 5)} e si vedono bene sullo schermo, e dieci perdono nitidezza a ${at.dpi('scan', 10)}. Venti si sono fermate a ${at.misses('scan', 20)}.`,
      `Cinque foto a ${at.dpi('photos', 5)} dpi, dieci a ${at.dpi('photos', 10)} o venti a ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Più di dieci pagine scansionate? Nella dimensione successiva ne stanno venti: {page}',
      variant: '2mb',
    },
    [
      [
        'Come fa un file a perdere quasi tutta la sua dimensione?',
        `Gli scanner salvano più dettagli di quanti ne vedi. Le nostre dieci pagine scansionate sono passate da ${at.before('scan', 10)} a ${at.fits('scan', 10)} portando le immagini da ${scanDpi} a ${at.dpi('scan', 10)} dpi.`,
      ],
      [
        'Posso mettere più documenti in un solo file da 1 MB?',
        'Sì. Circa cinque pagine scansionate ci stanno bene. Verso le dieci, i caratteri piccoli ne risentono.',
      ],
    ],
    'Aggiungi i documenti di testo dal loro file originale, non stampati e scansionati. Occupano pochissimo e lasciano più spazio alle scansioni.',
  );
}

function at2mb(): OwnText {
  const at = documentsAt('it', '2mb');
  return textOf(
    '2 MB',
    'Porta qualsiasi PDF a 2 MB o meno, per un sito che limita la dimensione dei file. Le scansioni brevi di solito vanno ancora bene per la stampa. Gratis.',
    [
      `Quasi tutti passano senza cambiare. 200 pagine occupavano ${at.fits('typed', 200)}, e solo 1000 pagine l'hanno superato di poco, con ${at.misses('typed', 1000)}.`,
      `Una pagina passa così come è stata scansionata. Cinque mantengono ${at.dpi('scan', 5)} dpi, dieci ${at.dpi('scan', 10)} e venti ${at.dpi('scan', 20)}.`,
      `Una foto mantiene ${at.dpi('photos', 1)} dpi, abbastanza per una buona stampa. Cinque ne mantengono ${at.dpi('photos', 5)}, dieci ${at.dpi('photos', 10)} e venti ${at.dpi('photos', 20)}.`,
    ],
    {
      text: "Se dieci pagine scansionate devono restare nitide, concedi un po' di più: {page}",
      variant: '3mb',
    },
    [
      [
        'La mia scansione perde qualità a 2 MB?',
        `Se è già sotto il limite no: la nostra pagina singola occupava ${at.before('scan', 1)} ed è tornata uguale. Cinque pagine scendono a ${at.dpi('scan', 5)} dpi, che si stampano ancora bene.`,
      ],
      [
        'Quante pagine scansionate stanno in 2 MB?',
        `Circa ${at.most('scan')} a colori, alla risoluzione minima. Con meno pagine, ognuna mantiene più dettagli.`,
      ],
    ],
    'Per una scansione lunga, dividi il PDF in due e invia entrambe le parti. Così ogni pagina mantiene più dettagli.',
  );
}

function at3mb(): OwnText {
  const at = documentsAt('it', '3mb');
  const less = documentsAt('it', '2mb');
  return textOf(
    '3 MB',
    'Fai scendere il tuo PDF a 3 MB o meno, una dimensione adatta a scansioni di circa dieci pagine. I caratteri piccoli di solito si leggono ancora. Gratis.',
    [
      `In pratica, nessun limite: nemmeno 1000 pagine di testo, con ${at.fits('typed', 1000)}, andavano compresse.`,
      `Con dieci pagine restano ${at.dpi('scan', 10)} dpi, che bastano per i caratteri piccoli. Con venti ne restano ${at.dpi('scan', 20)}, con cinque ${at.dpi('scan', 5)}.`,
      `Con cinque foto restano ${at.dpi('photos', 5)} dpi e con dieci ${at.dpi('photos', 10)}, bene sullo schermo e sulla carta. Con venti ne restano ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Venti pagine scansionate mantengono molti più dettagli qui: {page}',
      variant: '5mb',
    },
    [
      [
        'Conviene usare 3 MB invece di 2 MB?',
        `Per dieci pagine sì: le scansioni sono passate da ${less.dpi('scan', 10)} a ${at.dpi('scan', 10)} dpi, e le foto da ${less.dpi('photos', 10)} a ${at.dpi('photos', 10)}. Cinque pagine scansionate erano uguali in entrambi.`,
      ],
      [
        'Quanti fogli scansionati stanno in 3 MB?',
        `Venti a colori sono arrivati a ${at.fits('scan', 20)}. Il limite è di circa ${at.most('scan')}, dove le lettere perdono i bordi.`,
      ],
    ],
    'Scansioni entrambi i lati? Togli i retro vuoti, perché ognuno conta come una pagina intera.',
  );
}

function at5mb(): OwnText {
  const at = documentsAt('it', '5mb');
  return textOf(
    '5 MB',
    'Ottieni un PDF di 5 MB o meno, da inviare per email o a un sito. Dieci pagine scansionate di solito sembrano quasi uguali. Gratis e senza caricare nulla.',
    [
      'Niente da fare: 1000 pagine di testo ne hanno riempito meno della metà. Se un file di testo è più grande, contiene immagini.',
      `Cinque pagine mantengono ${at.dpi('scan', 5)} dpi, dieci ${at.dpi('scan', 10)} e venti ${at.dpi('scan', 20)}. Si leggono tutte bene, e fino a dieci si stampano bene.`,
      `Dieci foto mantengono ${at.dpi('photos', 10)} dpi, abbastanza per un album stampato. Venti ne mantengono ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Per una grossa pila di scansioni o un album grande, usa più spazio: {page}',
      variant: '10mb',
    },
    [
      [
        'Si nota che il file è stato compresso?',
        `Appena, fino a dieci pagine scansionate: ${at.dpi('scan', 10)} dpi sono quanto mostra la maggior parte degli schermi. Nei file più lunghi, ingrandisci i caratteri più piccoli per controllare.`,
      ],
      [
        'Il mio file resta sopra i 5 MB. E adesso?',
        `Forse ha più di ${at.most('scan')} pagine scansionate, o molti disegni e caratteri, che non si riducono. In quel caso dividi il PDF per dimensione.`,
      ],
    ],
    "Puoi confrontare la prima pagina prima e dopo, una accanto all'altra, prima di scaricare.",
  );
}

function at10mb(): OwnText {
  const at = documentsAt('it', '10mb');
  const less = documentsAt('it', '5mb');
  return textOf(
    '10 MB',
    'Fai rientrare un PDF in 10 MB o meno, per scansioni lunghe e album di foto troppo grandi da inviare. Ottieni la migliore qualità possibile. Gratis.',
    [
      'Il solo testo non arriva mai a tanto. Un file di testo sopra i 10 MB è pieno di immagini, e quelle si possono ridurre.',
      `Dieci pagine a ${at.dpi('scan', 10)} dpi si distinguono a stento dall'originale, e trenta mantengono ${at.dpi('scan', 30)}, ancora leggibili. Il limite è di circa ${at.most('scan')} pagine.`,
      `Dieci foto mantengono ${at.dpi('photos', 10)} dpi. Trenta sono passate da ${at.before('photos', 30)} a meno di 10 MB, a ${at.dpi('photos', 30)} dpi.`,
    ],
    {
      text: 'Il tuo limite è più alto? Scrivi qualsiasi dimensione nella pagina principale: {page}',
    },
    [
      [
        'Perché il mio allegato viene rifiutato se è sotto i 10 MB?',
        'La posta elettronica ingrandisce gli allegati lungo il percorso, quindi un file vicino al limite può superarlo. Per sicurezza, punta a 5 MB.',
      ],
      [
        'Se posso, uso tutti i 10 MB?',
        `Sì, se conta la qualità: dieci pagine scansionate hanno mantenuto ${at.dpi('scan', 10)} dpi qui e ${less.dpi('scan', 10)} con 5 MB. Su un telefono sembrano uguali, e il file più piccolo arriva prima.`,
      ],
    ],
    'Per un documento molto lungo, dividerlo per dimensione mantiene più dettagli che farlo stare in un solo file.',
  );
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, OwnText>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
