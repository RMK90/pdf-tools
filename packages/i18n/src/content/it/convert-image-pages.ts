import { formatOf, photoText } from '../measured/index.ts';
import type { PageContent } from '../types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [jpg, png, webp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('it', format).file,
) as [string, string, string];

const note = `Misurato con una foto di prova da ${photoText('it').megapixels} megapixel, salvata in ogni formato.`;

const uploaded = {
  question: 'Le mie immagini vengono caricate su un server?',
  answer: 'No. Vengono convertite sul tuo dispositivo.',
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
  return {
    title: `${from} in ${to} online gratis - convertire senza registrazione`,
    description,
    h1: `Convertire ${from} in ${to}`,
    intro,
    howTo,
    details: {
      heading: `${from} e ${to} a confronto`,
      note,
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded],
    goodToKnow,
  };
}

const convert = 'Fai clic su Converti immagini e scaricale una per una o in uno ZIP.';

export const convertImagePages: Readonly<Record<Pair, PageContent>> = {
  'png-to-jpg': pageOf('PNG', 'JPG', {
    description:
      'Passa le immagini PNG in JPG: con le foto occupano molto meno e si aprono ovunque. Anche tante insieme, gratis e senza caricare nulla.',
    intro:
      "Una foto salvata in PNG occupa molte volte più del necessario. Salvala in JPG, una sola immagine o un'intera cartella.",
    howTo: ['Aggiungi le tue immagini PNG.', convert],
    items: [
      ['Dimensione del file', `La nostra foto occupava ${png} in PNG e ${jpg} in JPG.`],
      [
        'Parti trasparenti',
        'Diventano bianche, quindi un logo senza sfondo si ritrova in un rettangolo bianco.',
      ],
      [
        'Bordi netti',
        'Intorno a lettere e linee sottili può comparire un leggero alone. Lascia le schermate in PNG.',
      ],
    ],
    next: { text: 'Ti serve il contrario? {page}', variant: 'jpg-to-png' },
    faq: [
      [
        'Perché la mia schermata si è ridotta appena?',
        "Il PNG occupa già poco con le grandi zone di un solo colore. Il JPG fa risparmiare con le foto, dove ogni pixel è un po' diverso.",
      ],
      [
        'Posso mettere dietro al logo un colore che non sia il bianco?',
        'Qui no. Prima metti il logo sullo sfondo che vuoi con un programma di disegno, poi convertilo.',
      ],
    ],
    goodToKnow: [
      'Il JPG viene salvato ad alta qualità, e in una foto a dimensione normale non vedi differenze.',
      'Quasi tutti i moduli online e le tipografie accettano il JPG. Il PNG, meno.',
      "Conserva il PNG se pensi di modificare ancora l'immagine.",
    ],
  }),
  'jpg-to-png': pageOf('JPG', 'PNG', {
    description:
      'Salva foto JPG in PNG per programmi e moduli che non accettano altro. Funziona con molti file insieme, gratis e senza caricare nulla.',
    intro:
      'Alcuni programmi, stampanti e giochi chiedono un PNG. Converti il tuo JPG senza perdere altro. Lo sfondo non viene tolto.',
    howTo: ['Aggiungi le tue foto JPG.', convert],
    items: [
      ['Dimensione del file', `Aumenta: ${jpg} in JPG sono diventati ${png} in PNG.`],
      ['Qualità', 'La stessa. Il PNG mantiene ogni pixel del JPG, compresi gli aloni che aveva.'],
      ['Sfondo', 'Lo stesso. Il PNG può avere parti trasparenti, ma convertendo non se ne creano.'],
    ],
    next: {
      text: 'Ora il file è troppo grande? Torna indietro da qui: {page}',
      variant: 'png-to-jpg',
    },
    faq: [
      [
        'Un JPG si vede meglio in PNG?',
        'No. Quello che il JPG ha perso non torna. Ma non si perde altro quando modifichi il PNG e lo salvi di nuovo.',
      ],
      [
        'Avrò uno sfondo trasparente?',
        'No, il bianco resta bianco. Per quello serve un programma che ritagli il soggetto.',
      ],
    ],
    goodToKnow: [
      'La posizione e i dati della fotocamera nella foto vengono tolti.',
      'Le foto scattate di lato escono dritte.',
      'Se un modulo si lamenta solo della dimensione, comprimi il JPG. Il PNG non aiuta.',
    ],
  }),
  'webp-to-jpg': pageOf('WebP', 'JPG', {
    description:
      'Hai scaricato un WebP che il tuo programma non apre? Passalo qui in JPG, uno solo o tanti. Gratis, senza registrazione, e i file restano a te.',
    intro:
      'I siti usano il WebP perché occupa poco, ma programmi vecchi, stampanti e moduli spesso lo rifiutano. In JPG, la stessa immagine si apre praticamente ovunque.',
    howTo: ['Aggiungi i tuoi file WebP.', convert],
    items: [
      [
        'Dimensione del file',
        `La nostra foto di prova è passata da ${webp} in WebP a ${jpg} in JPG.`,
      ],
      [
        'Qualità',
        'Viene salvata di nuovo ad alta qualità. In una foto non dovresti notare differenze.',
      ],
      ['Animazione', 'Un JPG non si muove. Di un WebP animato ricevi il primo fotogramma.'],
    ],
    next: {
      text: 'Per un logo o un disegno con parti trasparenti: {page}',
      variant: 'webp-to-png',
    },
    faq: [
      [
        'Perché le immagini che salvo dai siti finiscono in .webp?',
        "Il sito invia quel formato perché le pagine si aprano prima, e il browser salva ciò che ha ricevuto. L'immagine non ha nulla che non va.",
      ],
      [
        'Posso solo rinominare il file in .jpg?',
        'No. Cambia il nome, ma non il contenuto, e alcuni programmi continuano a rifiutarlo.',
      ],
    ],
    goodToKnow: [
      'Le parti trasparenti diventano bianche.',
      'La posizione e i dati della fotocamera, se ci sono, vengono tolti.',
      'Ti serve in un documento? Non occorre convertirlo prima: un WebP può entrare direttamente in un PDF.',
    ],
  }),
  'webp-to-png': pageOf('WebP', 'PNG', {
    description:
      'Crea un PNG da un WebP e mantieni le parti trasparenti, per loghi, adesivi e disegni. Gratis per quanti file vuoi e senza caricare nulla.',
    intro:
      'Il PNG è la scelta sicura per un logo, un adesivo o un disegno: ciò che è trasparente resta così e i bordi sono puliti. Lo sfondo di una foto non viene tolto.',
    howTo: ['Aggiungi le tue immagini WebP.', convert],
    items: [
      ['Parti trasparenti', "Restano trasparenti. Anche uno sfondo pieno resta com'è."],
      ['Qualità', 'Ogni pixel che vedi nel WebP è nel PNG.'],
      [
        'Dimensione del file',
        `Piccola con i colori uniformi, grande con le foto: la nostra è passata da ${webp} a ${png}.`,
      ],
    ],
    next: {
      text: 'Per le foto, questa coppia dà file molto più piccoli: {page}',
      variant: 'webp-to-jpg',
    },
    faq: [
      [
        'Il mio adesivo è animato. Che cosa succede?',
        'Il PNG mostra il primo fotogramma e non si muove.',
      ],
      [
        'Posso modificare il PNG dopo?',
        'Sì, in quasi tutti i programmi di disegno, e salvarlo di nuovo non costa qualità.',
      ],
    ],
    goodToKnow: [
      'Se il WebP aveva già aloni dovuti alla compressione, ci sono anche nel PNG.',
      'I programmi per ufficio più vecchi aprono il PNG, ma non il WebP.',
      'Per un sito web, tieni il WebP. Si apre prima.',
      'La posizione e i dati della fotocamera, se ci sono, vengono tolti.',
    ],
  }),
  'jfif-to-jpg': pageOf('JFIF', 'JPG', {
    description:
      "Passa da JFIF a JPG senza perdere nulla: è lo stesso tipo di immagine con un'altra estensione. Converti tanti file insieme, gratis.",
    intro:
      "A volte Windows salva le immagini dal web con l'estensione .jfif, e i moduli le rifiutano. Dentro sono normali JPG. Dai loro l'estensione che tutti riconoscono.",
    howTo: ['Aggiungi i file .jfif.', "Fai clic su Converti immagini. Non c'è nulla da impostare."],
    items: [
      ['Che cosa cambia', 'Solo la fine del nome.'],
      ['Che cosa costa', 'Nulla. Non cambia nessun pixel, e il file occupa esattamente lo stesso.'],
      [
        'Che cosa resta dentro',
        "Tutto, anche la posizione o la data se il file le ha. Per toglierle, ridimensiona l'immagine.",
      ],
    ],
    next: { text: 'Per altri formati, usa la pagina principale: {page}' },
    faq: [
      [
        "Che cos'è un file JFIF?",
        "JFIF è il modo standard di salvare un JPG, e praticamente ogni JPG lo segue. L'estensione compare solo per un'impostazione di Windows.",
      ],
      [
        'Potrei rinominarlo da solo?',
        "Sì, il risultato è lo stesso. Qui risparmi tempo con molti file, o su un telefono o un computer di lavoro che non lascia cambiare l'estensione.",
      ],
    ],
    goodToKnow: [
      'JPG, JPEG, JFIF e JPE sono quattro estensioni dello stesso formato.',
      "L'immagine non viene salvata di nuovo, quindi puoi farlo quante volte vuoi.",
      "Per evitare .jfif quando salvi un'immagine, scrivi tu .jpg alla fine del nome.",
    ],
  }),
};
