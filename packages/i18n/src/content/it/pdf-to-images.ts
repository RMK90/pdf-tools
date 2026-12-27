import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Fai clic sulle pagine che vuoi, o lasciale tutte.',
  'Scegli una risoluzione.',
  'Fai clic su Converti in immagini e scarica.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `PDF in ${format} online gratis - convertire senza registrazione`,
  h1: `Convertire PDF in ${format}`,
  intro: `Trasforma ogni pagina del tuo PDF in un'immagine ${format}. ${line} Non viene caricato nulla.`,
  howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
    title: 'Convertire PDF in immagine gratis - PDF in JPG o PNG',
    description:
      'Converti le pagine di un PDF in immagini JPG o PNG ad alta qualità, fino a 300 dpi. Tutte le pagine o solo alcune. Gratis e senza caricare nulla.',
    h1: 'Convertire un PDF in immagini',
    intro:
      'Trasforma un PDF in immagine JPG o PNG ad alta qualità, tutte le pagine o solo quelle che scegli. Non viene caricato nulla.',
    howTo: [
      'Scegli le pagine, o lasciale tutte.',
      'Scegli JPG o PNG e una risoluzione.',
      'Fai clic su Converti in immagini e scarica.',
    ],
    faq: [
      {
        question: 'Scelgo JPG o PNG?',
        answer:
          'JPG per foto e scansioni: i file sono piccoli. PNG per testo e disegni: i bordi restano netti, ma i file sono più grandi.',
      },
      {
        question: 'Quale risoluzione mi serve?',
        answer:
          "150 dpi si vedono nitidi su quasi tutti gli schermi. Usa 300 dpi per stampare e 72 dpi per un'occhiata veloce.",
      },
      {
        question: 'Posso ricavare così le foto contenute in un PDF?',
        answer: "No. Ricevi un'immagine di ogni pagina intera, non le singole foto che contiene.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Le immagini vengono create sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Le pagine molto grandi, come i poster, a 300 dpi possono non stare nella memoria del browser. Una risoluzione più bassa aiuta.',
      "In un'immagine il testo non si può selezionare né cercare, e i link non funzionano. Conserva il PDF.",
      'Le pagine hanno sempre lo sfondo bianco, anche in PNG.',
      'Le risposte di un modulo e i commenti di una pagina si vedono nella sua immagine.',
    ],
  },
  name: 'PDF in immagini',
  summary: 'Salva le pagine di un PDF come immagini JPG o PNG.',
  keywords: [
    'pdf in jpg',
    'pdf in png',
    'jpeg',
    'foto',
    'converti',
    'esportare',
    'alta qualità',
    'trasforma pdf in immagine jpg',
  ],
  labels: {
    start: 'Converti in immagini',
    working: 'Conversione in corso…',
    done: 'Le tue immagini sono pronte',
    options: {
      format: {
        label: 'Formato',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'File piccoli. Adatto a foto e scansioni.',
          png: 'Esatto, con file più grandi.',
        },
      },
      dpi: {
        label: 'Risoluzione',
        choices: { '72': '72 dpi', '150': '150 dpi', '300': '300 dpi' },
        hints: {
          '72': "Per un'occhiata veloce sullo schermo.",
          '150': 'Nitida su quasi tutti gli schermi.',
          '300': 'Per stampare.',
        },
      },
    },
  },
  variants: {
    jpg: variant('JPG', pdfToPicturesFacts.jpg, 'I JPG occupano poco e si aprono ovunque.'),
    png: variant('PNG', pdfToPicturesFacts.png, 'Il PNG mantiene netti testo e disegni.'),
  },
};
