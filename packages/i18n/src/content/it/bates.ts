import type { LocalContent } from '../types.ts';

export const bates: LocalContent = {
  page: {
    title: 'Numerazione Bates per PDF online gratis',
    description:
      "Aggiungi la numerazione Bates a uno o più PDF insieme. I numeri continuano da un file all'altro, con un tuo prefisso. Non viene caricato nulla.",
    h1: 'Aggiungere la numerazione Bates ai PDF',
    intro:
      "Dai a ogni pagina di una raccolta un numero suo, come ABC-000123. Prima di iniziare vedi il primo e l'ultimo numero di ogni file.",
    howTo: [
      "Aggiungi i file e trascinali nell'ordine giusto.",
      'Imposta il testo, il primo numero e quante cifre.',
      'Fai clic su Aggiungi i numeri Bates e scarica.',
    ],
    faq: [
      {
        question: "Che cos'è la numerazione Bates?",
        answer:
          'Una numerazione unica per un insieme di documenti, così “ABC-000123” indica una sola pagina. La usano studi legali, revisori e archivi.',
      },
      {
        question: 'Come continuo una serie precedente?',
        answer:
          'Scrivi il numero successivo come primo numero, e usa lo stesso testo e lo stesso numero di cifre.',
      },
      {
        question: 'Ottengo un solo PDF o più di uno?',
        answer:
          'Tanti quanti ne hai aggiunti, uno per uno o in uno ZIP. Se vuoi un solo PDF, prima unisci i file.',
      },
      {
        question: 'I miei file vengono caricati su un server?',
        answer: 'No. Vengono numerati sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      "I numeri seguono l'ordine dell'elenco. Se sposti un file, il suo intervallo si aggiorna subito.",
      "Dopo 999 con tre cifre viene 1000. Scegli abbastanza cifre dall'inizio, così file ed elenchi si ordinano bene.",
      'I numeri sono testo ricercabile, quindi un editor di PDF può cambiarli. Se è importante, proteggi i file finiti.',
      "Testo e numero insieme indicano una pagina e nessun'altra, quindi non riusare mai un intervallo.",
    ],
  },
  name: 'Numerazione Bates',
  summary: "Numera più PDF in un'unica serie.",
  keywords: [
    'numerazione bates pdf',
    'più pdf',
    'legale',
    'prove',
    'allegati',
    'serie',
    'numerazione',
  ],
  labels: {
    start: 'Aggiungi i numeri Bates',
    working: 'Aggiunta dei numeri Bates…',
    done: 'I tuoi PDF sono pronti',
    options: {
      prefix: { label: 'Testo prima del numero' },
      start: { label: 'Primo numero' },
      length: { label: 'Numero di cifre, con zeri iniziali' },
      suffix: { label: 'Testo dopo il numero' },
      position: {
        label: 'Posizione',
        choices: {
          'bottom-right': 'In basso a destra',
          'bottom-center': 'In basso al centro',
          'bottom-left': 'In basso a sinistra',
          'top-right': 'In alto a destra',
          'top-center': 'In alto al centro',
          'top-left': 'In alto a sinistra',
        },
      },
      digits: { label: 'Cifre', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distanza dal bordo in mm' },
      size: { label: 'Dimensione del carattere in punti' },
      bold: { label: 'Grassetto' },
    },
  },
  variants: {},
};
