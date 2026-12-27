import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'Ritagliare PDF online gratis - tagliare i margini',
    description:
      'Ritaglia le pagine di un PDF con un riquadro, con margini precisi o in base al contenuto. Le parti tagliate sono nascoste, non eliminate. Gratis.',
    h1: 'Ritagliare un PDF',
    intro:
      'Tieni solo la parte che ti serve di ogni pagina: disegna un riquadro, o adatta ogni pagina al suo contenuto. Il resto viene nascosto, non eliminato dal file.',
    howTo: [
      'Disegna un riquadro intorno alla parte da tenere, o scegli “Ritaglia sul contenuto”.',
      'Dai a una pagina un riquadro suo con “Solo questa pagina”.',
      'Fai clic su Ritaglia PDF e scarica.',
    ],
    faq: [
      {
        question: 'La parte tagliata viene eliminata?',
        answer:
          'No, è nascosta ma ancora nel file. Con un editor di PDF si può far ricomparire, quindi non usare il ritaglio per i dati privati.',
      },
      {
        question: 'Come tolgo per sempre la parte nascosta?',
        answer:
          'Converti il PDF ritagliato in immagini e crea con quelle un nuovo PDF. Il testo non si potrà più selezionare.',
        next: {
          text: 'Per togliere dati privati dal file stesso, usa: {page}',
          tool: 'redact',
        },
      },
      {
        question: 'Perché la mia scansione non viene ritagliata?',
        answer:
          'I bordi scuri e i puntini contano come contenuto. Disegna un riquadro o scrivi margini precisi.',
      },
      {
        question: 'Come tolgo delle pagine da un PDF?',
        answer:
          'Usa “Estrarre pagine da un PDF”. Ritagliare cambia solo quanto vedi di ogni pagina.',
      },
      {
        question: 'Il mio file viene caricato su un server?',
        answer: 'No. Viene ritagliato sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Il riquadro segue la dimensione della pagina, quindi uno solo vale per pagine di formati diversi. I margini precisi sono uguali su ogni pagina.',
      'Adattando al contenuto, ogni pagina ha una sua dimensione. Le pagine vuote restano come sono.',
    ],
  },
  name: 'Ritagliare pagine',
  summary: 'Taglia i margini o adatta le pagine al loro contenuto.',
  keywords: [
    'margini',
    'tagliare margini',
    'bordi',
    'spazio bianco',
    'ritaglia',
    'ritagliare pagine pdf',
  ],
  labels: {
    start: 'Ritaglia PDF',
    working: 'Ritaglio in corso…',
    done: 'Il tuo PDF è pronto. Le parti tagliate sono nascoste, non eliminate.',
    options: {
      top: { label: 'Sopra in mm' },
      right: { label: 'Destra in mm' },
      bottom: { label: 'Sotto in mm' },
      left: { label: 'Sinistra in mm' },
      space: { label: 'Spazio intorno al contenuto in mm' },
    },
  },
  variants: {},
};
