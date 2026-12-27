import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  "Trascina le immagini nell'ordine giusto.",
  'Scegli il formato della pagina e il margine.',
  'Fai clic su Crea PDF e scarica.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `${format} in PDF online gratis - convertire senza registrazione`,
  h1: `Convertire ${format} in PDF`,
  intro: `Trasforma una o più immagini ${format} in un PDF, una per pagina. ${line} Non viene caricato nulla.`,
  howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'Convertire immagine in PDF gratis - JPG, PNG e WebP',
    description:
      "Trasforma immagini JPG, PNG e WebP in un PDF, una per pagina e nell'ordine che vuoi. Gratis, senza registrazione e senza caricare nulla.",
    h1: 'Convertire immagini in PDF',
    intro:
      'Riunisci più immagini in un solo PDF, una per pagina. Le foto mantengono la qualità ed escono dritte. Non viene caricato nulla.',
    howTo,
    faq: [
      {
        question: 'Quali formati di immagine funzionano?',
        answer:
          'JPG, PNG, WebP, GIF e BMP. Le foto HEIC di un iPhone funzionano nei browser che le sanno mostrare, come Safari. Negli altri, prima salvale in JPG.',
      },
      {
        question: 'Le mie immagini perdono qualità?',
        answer:
          'JPG e PNG no: ogni pixel resta uguale. WebP e HEIC si salvano di nuovo ad alta qualità, e non dovresti notare differenze.',
      },
      {
        question: 'Posso mettere più immagini su una pagina?',
        answer: "No. Ogni immagine ha una pagina sua, nell'ordine dell'elenco.",
      },
      {
        question: 'Le mie immagini vengono caricate su un server?',
        answer: 'No. Il PDF viene creato sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'La posizione, la data e i dati della fotocamera salvati in una foto non entrano nel PDF.',
      'Ciò che è trasparente resta trasparente, e di una GIF animata si usa solo il primo fotogramma.',
      "Le foto WebP e HEIC molto grandi possono perdere un po' di risoluzione su un telefono.",
      'Il PDF occupa più o meno quanto le sue immagini. Se un modulo limita la dimensione, poi comprimilo.',
    ],
  },
  name: 'Immagini in PDF',
  summary: 'Riunisci foto e immagini in un solo PDF.',
  keywords: [
    'jpg in pdf',
    'jpeg',
    'png',
    'foto',
    'foto in pdf',
    'scansionare',
    'converti',
    'convertire immagine in pdf',
  ],
  labels: {
    start: 'Crea PDF',
    working: 'Creazione del PDF…',
    done: 'Il tuo PDF è pronto',
    options: {
      page: {
        label: 'Formato della pagina',
        choices: { image: "Come l'immagine", a4: 'A4', letter: 'Letter' },
      },
      orientation: {
        label: 'Orientamento',
        choices: { auto: 'Secondo ogni immagine', portrait: 'Verticale', landscape: 'Orizzontale' },
      },
      margin: {
        label: 'Margine',
        choices: { none: 'Nessuno', small: 'Piccolo', large: 'Grande' },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'Le foto entrano così come sono, senza perdere qualità.',
    ),
    png: variant('PNG', picturesToPdfFacts.png, 'Ogni pixel resta uguale, e anche la trasparenza.'),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      'Utile per le immagini salvate da un sito, che molti programmi non aprono.',
    ),
  },
};
