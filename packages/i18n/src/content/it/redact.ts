import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'Oscurare PDF online gratis - nascondere testo e dati',
    description:
      'Oscura testo, nomi e immagini in un PDF, per sempre. Ciò che sta sotto un riquadro viene tolto dal file, non solo coperto. Senza caricare nulla.',
    h1: 'Oscurare un PDF',
    intro:
      "Disegna riquadri su ciò che nessuno deve leggere. Tutto quello che c'è sotto viene eliminato, non solo coperto, e il risultato viene controllato prima di consegnartelo.",
    howTo: [
      "Disegna un riquadro su ciò che vuoi eliminare, un po' più largo delle parole.",
      'Fai clic su Oscura PDF, poi controlla ogni pagina e le parole ripetute.',
      "Scarica, e conserva l'originale in un posto privato.",
    ],
    faq: [
      {
        question: 'Oscurare i dati sensibili di un PDF li elimina davvero?',
        answer:
          'Sì. Per censurare un PDF, molti programmi ci disegnano solo un riquadro sopra. Qui il testo viene tolto, e se sotto un riquadro resta qualcosa, non viene creato nessun file.',
      },
      {
        question: 'Lo stesso nome viene tolto anche dalle altre pagine?',
        answer:
          'Solo dove lo segni. Poi vedi dove altro compaiono le stesse parole e puoi segnarle. Nelle immagini non si può cercare, e altre grafie non vengono trovate.',
        next: {
          text: 'Per cercare testo sotto i riquadri, commenti e allegati: {page}',
          tool: 'inspect',
        },
      },
      {
        question: "Si può indovinare che cosa c'era?",
        answer:
          'A volte. La lunghezza di un riquadro fa intuire quella della parola. Disegnalo più largo, o su tutta la riga.',
      },
      {
        question: 'Funziona con le scansioni?',
        answer:
          "Sì. Quella parte dell'immagine viene cancellata, insieme al testo ricercabile sotto il riquadro. Cerca tu le ripetizioni nelle altre pagine.",
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene oscurato sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Segnalibri, allegati, script, proprietà e tag per lettori di schermo vengono sempre eliminati, perché possono contenere le stesse parole. Il PDF diventa meno accessibile.',
      'Le firme digitali vengono tolte. Un campo modulo toccato da un riquadro viene eliminato per intero, ovunque compaia il suo valore.',
      'Per controllare un PDF oscurato, prova a selezionare o copiare il testo sotto un riquadro. Non deve esserci nulla.',
      'Se qualcosa non si può togliere in modo sicuro, non viene creato nessun file. Converti le pagine in immagini, creane un PDF e oscura quello.',
    ],
  },
  name: 'Oscurare PDF',
  summary: 'Elimina per sempre testo e immagini da un PDF.',
  keywords: [
    'censurare pdf',
    'oscurare dati sensibili pdf',
    'annerire',
    'nascondere testo',
    'coprire',
    'dati personali',
    'omissis',
    'nomi',
  ],
  labels: {
    start: 'Oscura PDF',
    working: 'Oscuramento e controllo in corso…',
    done: 'Oscurato. Controlla ogni pagina prima di scaricare.',
    options: {
      colour: { label: 'Colore del riquadro', choices: { black: 'Nero', white: 'Bianco' } },
    },
  },
  variants: {},
};
