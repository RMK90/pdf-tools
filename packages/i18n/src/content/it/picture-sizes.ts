import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from '../measured/index.ts';
import type { Details } from '../types.ts';

type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const photo = photoText('it');
const note = `Misurato con due foto di prova da ${photo.megapixels} megapixel (${photo.pixels}). La qualità di un JPG va da 1 a 100.`;

const uploaded = {
  question: 'La mia immagine viene caricata su un server?',
  answer: 'No. Viene ridimensionata sul tuo dispositivo.',
};

const textOf = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Che cosa resta di una foto del telefono in ${size}`,
    note,
    items: [
      { name: 'Una foto piena di dettagli', text: busy },
      { name: 'Una tranquilla, come un ritratto', text: calm },
      { name: 'A che cosa serve', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploaded],
  goodToKnow,
});

function at20kb(): OwnText {
  const at = picturesAt('it', '20kb');
  return textOf(
    '20 KB',
    'Comprimi immagini a 20 KB o meno, per una firma o una piccola foto in un modulo. Ricevi la migliore qualità che ci sta. Gratis e senza registrazione.',
    [
      `Si è ridotta a ${at.pixels('busy')} pixel con qualità ${at.quality('busy')}. Foglie e capelli si confondono.`,
      `Uno sfondo uniforme ha lasciato spazio per ${at.pixels('calm')} pixel con qualità ${at.quality('calm')}.`,
      'Una piccola foto accanto a un nome, o una firma. I visi si riconoscono, ma le scritte nella foto non si leggono.',
    ],
    { text: 'Se il modulo lo permette, usa più del doppio: {page}', variant: '50kb' },
    [
      [
        'Perché a 20 KB la mia immagine appare a quadretti?',
        "Pochissimi byte devono coprire tutta l'immagine. Prima ritaglia il viso o la firma, così vanno tutti alla parte che conta.",
      ],
      [
        'Posso inviare la foto di un documento in 20 KB?',
        'Una che si legga, no. Va bene una sola riga, come una firma o un numero, se la ritagli stretta.',
      ],
    ],
    'Aiuta un muro liscio dietro la persona: occupa poco e lascia di più al viso.',
    'Fotografa la firma con una buona luce, con inchiostro scuro su carta bianca.',
    "Su un monitor grande, un'immagine così riempie solo un angolo.",
  );
}

function at50kb(): OwnText {
  const at = picturesAt('it', '50kb');
  return textOf(
    '50 KB',
    "Riduci una foto a 50 KB o meno, per il ritratto di un modulo o di un profilo. L'immagine viene compressa solo quanto serve. Gratis e senza caricare nulla.",
    [
      `Ha mantenuto ${at.pixels('busy')} pixel con qualità ${at.quality('busy')}: si riconosce, ma senza i particolari più fini.`,
      `Ha mantenuto ${at.pixels('calm')} pixel con qualità ${at.quality('calm')}, e il viso è la parte più chiara.`,
      'Un ritratto in un modulo o un profilo, grande più o meno come un francobollo o una tessera. Ingrandito, appare sfocato.',
    ],
    {
      text: 'Per una foto che qualcuno aprirà e guarderà, sali di un gradino: {page}',
      variant: '100kb',
    },
    [
      [
        'Mi chiedono 50 KB e anche pixel precisi. Imposto entrambi?',
        `Sì. Con meno pixel di ${at.pixels('busy')} si vede persino meglio, perché a ognuno toccano più byte. Se ne chiedi molti di più, puoi riceverne meno di quelli scritti.`,
      ],
      [
        'JPG o PNG per 50 KB?',
        'JPG per qualsiasi foto. Un PNG si riduce solo perdendo pixel, e ne resterebbero pochissimi. Usa PNG per un logo semplice.',
      ],
    ],
    'Le scritte piccole, come il nome su un tesserino, a questa dimensione si perdono.',
    'Prima ritaglia la foto a testa e spalle, e il viso mantiene più dettagli.',
  );
}

function at100kb(): OwnText {
  const at = picturesAt('it', '100kb');
  return textOf(
    '100 KB',
    "Comprimi un'immagine a 100 KB o meno, per una domanda o un messaggio. I visi di solito restano chiari, e confronti prima di salvare. Gratis.",
    [
      `È scesa a ${at.pixels('busy')} pixel con qualità ${at.quality('busy')}. Da vicino, rami e mattoni si confondono.`,
      `È scesa a ${at.pixels('calm')} pixel con qualità ${at.quality('calm')}, più grande e più pulita.`,
      'Ritratti per domande, immagini in un messaggio o piccole in un sito. Si legge un cartello a lettere grandi, ma non una pagina di testo.',
    ],
    {
      text: 'Perché si legga una pagina fotografata, usa la dimensione successiva: {page}',
      variant: '200kb',
    },
    [
      [
        'Perché due foto finiscono con pixel diversi?',
        `I dettagli occupano spazio. Un albero cambia da un pixel all'altro, un muro no. Così la foto tranquilla ha mantenuto ${at.pixels('calm')} pixel e l'altra ${at.pixels('busy')}.`,
      ],
      [
        "Meglio un'immagine piccola e nitida o una grande e sfocata?",
        "Per i visi, di solito la prima. Scrivi una misura in pixel più piccola accanto al limite di 100 KB, e l'immagine esce più nitida.",
      ],
    ],
    'Prima scende la qualità. Si tolgono pixel solo quando non basta.',
    'Uno sfondo sfocato, come nella modalità ritratto, lascia più spazio al viso.',
  );
}

function at200kb(): OwnText {
  const at = picturesAt('it', '200kb');
  const more = picturesAt('it', '500kb');
  return textOf(
    '200 KB',
    "Porta un'immagine a 200 KB o meno, per un sito o la foto di una pagina. Ricevi la migliore qualità che ci sta. Gratis e senza registrazione.",
    [
      `Sono rimasti ${at.pixels('busy')} pixel con qualità ${at.quality('busy')}. Su un telefono somiglia molto all'originale.`,
      `Sono rimasti ${at.pixels('calm')} pixel con qualità ${at.quality('calm')}, più di quanti ne mostrano molti portatili.`,
      "Immagini per un sito o un'inserzione, e la foto di una pagina che riempie l'inquadratura. I caratteri normali così si leggono.",
    ],
    { text: "Se puoi inviare di più, l'immagine ci guadagna molto: {page}", variant: '500kb' },
    [
      [
        'Come fotografo un documento perché bastino 200 KB?',
        "Tieni il telefono dritto sopra la pagina, riempi l'inquadratura e usa la luce del giorno. Il tavolo e le ombre sprecano lo spazio che serve alle lettere.",
      ],
      [
        'Il mio limite è 500 KB. È più sicuro stare a 200 KB?',
        `No, perdi solo dettagli: la stessa foto ha mantenuto ${more.pixels('busy')} pixel con 500 KB e ${at.pixels('busy')} qui. Il risultato non supera mai il limite.`,
      ],
    ],
    'Se le pagine sono più di una, crea un PDF invece di inviare tante foto.',
    'Un sito si apre prima con immagini di questa dimensione che con le foto intere del telefono.',
  );
}

function at500kb(): OwnText {
  const at = picturesAt('it', '500kb');
  return textOf(
    '500 KB',
    'Comprimi una foto a 500 KB o meno, una dimensione pensata per lo schermo intero. Ricevi la migliore qualità che ci sta. Gratis e senza caricare nulla.',
    [
      `Il risultato ha ${at.pixels('busy')} pixel con qualità ${at.quality('busy')}. Per notare qualcosa bisogna guardare da vicino l'erba o la stoffa.`,
      `Il risultato ha ${at.pixels('calm')} pixel con qualità ${at.quality('calm')}, tre quarti della larghezza originale.`,
      'Vederla a schermo intero, foto di documenti con caratteri piccoli e piccole stampe su carta.',
    ],
    {
      text: 'Perché una foto tranquilla mantenga tutti i suoi pixel, raddoppia il limite: {page}',
      variant: '1mb',
    },
    [
      [
        'Perché ricevo meno pixel, e non solo meno qualità?',
        `Sotto una qualità di circa ${at.quality('busy')}, chiunque nota quadretti e bordi colorati. Qualche pixel in meno non si nota finché non ingrandisci.`,
      ],
      [
        'Ritaglio prima o dopo?',
        "Prima. Ritaglia l'originale, poi porta il risultato a 500 KB. Così tutto il limite va alla parte che vuoi mostrare.",
      ],
    ],
    'Dopo puoi ancora tagliare metà della larghezza e averne abbastanza per un sito.',
    'Molte app di messaggi riducono le foto quando le invii. Invia la tua come file perché arrivi uguale.',
  );
}

function at1mb(): OwnText {
  const at = picturesAt('it', '1mb');
  // The words below say that this photograph keeps all of its pixels.
  if (!at.keepsPixels('calm') || at.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return textOf(
    '1 MB',
    'Fai scendere una foto a 1 MB o meno. Di solito mantiene quasi tutti i suoi pixel, abbastanza per le stampe più comuni. Gratis e senza caricare nulla.',
    [
      `Ha perso circa un decimo della larghezza e dell'altezza, fino a ${at.pixels('busy')} pixel con qualità ${at.quality('busy')}.`,
      `Ha mantenuto i suoi ${at.pixels('calm')} pixel. È scesa solo la qualità, a ${at.quality('calm')}.`,
      "Stampe nei formati comuni, presentazioni, e archivi quando conservi l'originale altrove.",
    ],
    {
      text: 'Per non perdere nemmeno un pixel di una foto piena di dettagli: {page}',
      variant: '2mb',
    },
    [
      [
        'Una foto da 1 MB va bene per la stampa?',
        `Sì, per un album o una cornice da tavolo: anche la foto piena di dettagli ha mantenuto ${at.pixels('busy')} pixel. Per un poster, invia l'originale.`,
      ],
      [
        'Conta con quale telefono è stata scattata?',
        "Poco. Più megapixel vuol dire più da togliere, quindi i risultati si somigliano. Conta di più che cosa c'è nella foto.",
      ],
    ],
    'Una scena tranquilla, come la neve, mantiene più pixel di un mercato affollato.',
    'Invii più foto per email? Dieci come queste fanno circa 10 MB.',
  );
}

function at2mb(): OwnText {
  const at = picturesAt('it', '2mb');
  if (!at.keepsPixels('calm') || !at.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return textOf(
    '2 MB',
    "Ottieni un'immagine di 2 MB o meno. A dimensione normale di solito non si nota la differenza, e le foto del telefono mantengono i loro pixel. Gratis.",
    [
      `Ha mantenuto tutti i pixel. Il file è passato da ${at.before('busy')} a ${at.size('busy')} solo con la qualità, ora ${at.quality('busy')}.`,
      `Anche questa li ha mantenuti tutti, con qualità ${at.quality('calm')}. L'originale occupava ${at.before('calm')}.`,
      "Quasi tutto ciò che faresti con l'originale: stampe grandi, ritagli successivi, o darla a un grafico.",
    ],
    { text: 'Per qualsiasi altro limite, scrivilo nella pagina principale: {page}' },
    [
      [
        "Si distingue una foto da 2 MB dall'originale?",
        `Una accanto all'altra e ingrandite, forse, nei motivi più fini. A dimensione normale no: con qualità ${at.quality('busy')} i cambiamenti sono troppo piccoli.`,
      ],
      [
        'La mia immagine è già sotto i 2 MB. Mi serve questo?',
        "No, inviala così com'è. Salvarla di nuovo in JPG può persino farla crescere, ma mai oltre i 2 MB.",
      ],
    ],
    'Vuoi togliere la posizione e la data? Succede anche qui, qualunque sia la dimensione della tua immagine.',
    'Scegli JPG per le foto. In PNG, una foto del telefono dovrebbe perdere pixel per starci.',
  );
}

/** The page for an exact size in pixels. */
function at480x640(): OwnText {
  const at = picturesAt('it', '480x640');
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    description:
      "Ridimensiona la tua immagine a 480 x 640 pixel, e mostrala tutta o riempi l'intera misura. Gratis, senza registrazione e senza caricare nulla.",
    details: {
      heading: 'Che cosa succede alla tua foto a 480 x 640',
      note,
      items: [
        {
          name: 'Una foto verticale del telefono',
          text: 'Quasi tutti i telefoni scattano in questa forma, quindi non si taglia e non si aggiunge nulla.',
        },
        {
          name: 'Una foto orizzontale',
          text: `“Mostra tutta l'immagine” la lascia alta ${height} pixel, con il bianco sopra e sotto. “Riempi la misura” tiene il ${width}% centrale della larghezza.`,
        },
        {
          name: 'Dimensione del file',
          text: `Le nostre foto sono arrivate a ${at.size('busy')} e ${at.size('calm')} con qualità ${at.quality('busy')}.`,
        },
      ],
      next: {
        text: 'Per altre misure, scrivi larghezza e altezza nella pagina principale: {page}',
      },
    },
    faq: [
      {
        question: '480 x 640 è verticale o orizzontale?',
        answer:
          'Verticale: 480 pixel di larghezza e 640 di altezza. Se la vogliono orizzontale, scambia i due numeri.',
      },
      {
        question: "C'è anche un limite in KB. Come imposto entrambi?",
        answer:
          "Scrivi il limite in “Dimensione massima (KB)”. L'immagine mantiene 480 per 640 pixel, a meno che il limite non sia molto basso. Il risultato mostra la sua misura.",
      },
      {
        question: 'La mia immagine è più piccola. Diventerà più nitida?',
        answer:
          'No. Viene allargata, e questo aggiunge pixel ma non dettagli. Cerca una versione più grande.',
      },
      uploaded,
    ],
    goodToKnow: [
      'Le regole per le foto dei documenti ufficiali cambiano, quindi controlla che cosa chiedono oltre alla misura.',
      'Scegli PNG se lo spazio intorno deve essere trasparente invece che bianco.',
      'Posizione, data e dati della fotocamera vengono tolti.',
    ],
  };
}

/** By the id of the variant. */
export const pictureSizes: Readonly<Record<string, OwnText>> = {
  '20kb': at20kb(),
  '50kb': at50kb(),
  '100kb': at100kb(),
  '200kb': at200kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '480x640': at480x640(),
};
