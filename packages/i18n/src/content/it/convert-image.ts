import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: 'Convertitore di immagini gratis - JPG, PNG, WebP e altro',
    description:
      'Converti immagini in JPG, PNG o WebP, una sola o tante insieme. Legge anche GIF e BMP. Gratis, senza registrazione e senza caricare nulla.',
    h1: "Convertire un'immagine",
    intro:
      'Converti una sola immagine, o tante insieme, in JPG, PNG o WebP. Vanno bene anche i file GIF e BMP.',
    howTo: [
      'Aggiungi le immagini, anche di formati diversi.',
      'Scegli il nuovo formato.',
      'Fai clic su Converti immagini e scaricale una per una o in uno ZIP.',
    ],
    faq: [
      {
        question: 'Quale formato scelgo?',
        answer:
          'JPG per le foto: occupa poco ed è accettato ovunque. PNG per schermate e loghi: esatto e con trasparenza. WebP per i siti: di solito il più piccolo, ma non tutti i programmi lo aprono.',
      },
      {
        question: 'Convertire la mia immagine in JPG fa perdere qualità?',
        answer:
          'Pochissima: JPG e WebP si salvano ad alta qualità, e non dovresti notare differenze. In PNG non si perde nulla.',
      },
      {
        question: 'Convertire la mia immagine in PNG toglie lo sfondo?',
        answer:
          'No. Ciò che è trasparente resta così in PNG e WebP e diventa bianco in JPG, ma non si creano nuove parti trasparenti.',
      },
      {
        question: 'Le mie immagini vengono caricate su un server?',
        answer: 'No. Vengono convertite sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Legge JPG, JPEG, JFIF, PNG, WebP, GIF e BMP. AVIF e HEIC funzionano solo nei browser che li sanno mostrare.',
      "Posizione e dati della fotocamera vengono tolti. Un'immagine già nel formato scelto resta uguale, con i suoi dati.",
      'Alcuni browser non sanno salvare in WebP. In quel caso vedi un avviso, non un file nel formato sbagliato.',
      'Ti servono le immagini in un solo documento? Convertile in PDF.',
    ],
  },
  name: 'Convertire immagini',
  summary: 'Converti immagini in JPG, PNG o WebP.',
  keywords: [
    'convertitore',
    'converti',
    'cambiare formato',
    'foto',
    'jpg',
    'jpeg',
    'png',
    'webp',
    'jfif',
    'avif',
    'gif',
    'bmp',
    'convertire immagine in jpg',
    'convertire immagine in png',
  ],
  labels: {
    start: 'Converti immagini',
    working: 'Conversione in corso…',
    done: 'Le tue immagini sono pronte',
    options: {
      format: {
        label: 'Nuovo formato',
        choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
        hints: {
          jpg: 'Occupa poco, per le foto. Ciò che è trasparente diventa bianco.',
          png: 'Esatto, per disegni e schermate. Non toglie lo sfondo.',
          webp: 'Di solito il più piccolo. Non tutti i programmi lo aprono.',
        },
      },
    },
  },
  variants: convertImagePages,
};
