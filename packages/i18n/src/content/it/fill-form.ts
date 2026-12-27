import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'Compilare PDF online gratis - senza registrazione',
    description:
      'Compila i campi di un modulo PDF direttamente sulla pagina. Gratis, senza registrazione, e ciò che scrivi non lascia il tuo dispositivo.',
    h1: 'Compilare un modulo PDF',
    intro:
      'Compila un modulo PDF online, direttamente sulla pagina. Lascia i campi modificabili o rendi definitive le tue risposte. Non viene caricato nulla.',
    howTo: [
      'Compila i campi. Tab passa a quello successivo.',
      'Scegli se le risposte si possono ancora cambiare.',
      'Fai clic su Salva le modifiche e scarica.',
    ],
    faq: [
      {
        question: 'Perché il mio modulo non ha campi?',
        answer:
          'Sembra soltanto un modulo: righe e caselle sono solo disegnate. Usa “Scrivere su un PDF” per scriverci sopra.',
      },
      {
        question: 'Perché alcuni moduli ufficiali non si possono compilare qui?',
        answer:
          "Usano il formato XFA e spesso mostrano “Please wait”. Pochi programmi lo leggono. Chiedi un normale modulo PDF a chi te l'ha inviato.",
      },
      {
        question: 'I totali vengono calcolati?',
        answer:
          'No. Per la tua sicurezza, qui gli script nei documenti non vengono mai eseguiti. Scrivi tu i totali e controlla le risposte, perché il modulo non può farlo.',
      },
      {
        question: 'Quello che scrivo viene caricato su un server?',
        answer:
          'No. Il modulo viene compilato e salvato sul tuo dispositivo, e le tue risposte non vengono conservate.',
      },
    ],
    goodToKnow: [
      'Le risposte definitive diventano testo normale. Nessuno può cambiarle con un clic.',
      'Puoi scrivere anche in arabo. Se poi modifichi il campo in un altro programma, il suo carattere potrebbe non avere quelle lettere.',
      'I campi per la firma restano vuoti. Per aggiungere una firma disegnata, usa poi “Firmare un PDF”.',
      'I campi che uno script calcolerebbe mantengono il valore che avevano.',
    ],
  },
  name: 'Compilare modulo',
  summary: 'Compila i campi di un modulo PDF e salvalo.',
  keywords: [
    'modulo',
    'moduli',
    'campi',
    'domanda',
    'riempire',
    'compila',
    'compilare pdf',
    'compilare moduli pdf',
  ],
  labels: {
    start: 'Salva le modifiche',
    working: 'Salvataggio…',
    done: 'Il tuo PDF è pronto',
    options: { flatten: { label: 'Rendi definitive le risposte, così non si possono modificare' } },
  },
  variants: {},
};
