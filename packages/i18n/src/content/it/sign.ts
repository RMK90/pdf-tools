import type { LocalContent } from '../types.ts';

export const sign: LocalContent = {
  page: {
    title: 'Firmare PDF online gratis - senza registrazione',
    description:
      "Firma un PDF online: disegna o scrivi la tua firma, o usane un'immagine, e aggiungi la data se serve. Gratis e senza caricare nulla.",
    h1: 'Firmare un PDF',
    intro:
      "Disegna la tua firma, scrivi il tuo nome o usa una foto della firma. È una firma visiva, come l'inchiostro sulla carta, non una firma con certificato.",
    howTo: [
      "Disegna o scrivi la tua firma, o aggiungine un'immagine.",
      'Trascinala al suo posto e ridimensionala. Aggiungi la data se serve.',
      'Fai clic su Firma PDF e scarica.',
    ],
    faq: [
      {
        question: 'È una firma digitale?',
        answer:
          'No. È solo visiva e non ha un certificato. Non prova chi ha firmato né che il file sia rimasto uguale. Se basta, dipende dalla legge e da chi la riceve.',
      },
      {
        question: 'Posso firmare più pagine?',
        answer:
          "Sì. Aggiungi di nuovo la firma su un'altra pagina, o usa “Su ogni pagina” per metterla ovunque nello stesso punto.",
      },
      {
        question: 'Come uso una foto della mia firma?',
        answer:
          "Firma con una penna scura su carta bianca e scatta la foto con una buona luce. La carta si può togliere, così si vede solo l'inchiostro.",
      },
      {
        question: 'Il file o la firma vengono caricati su un server?',
        answer:
          'No. Restano entrambi sul tuo dispositivo, e la firma sparisce quando chiudi la pagina.',
      },
    ],
    goodToKnow: [
      "Puoi scrivere il tuo nome in lettere latine o arabe. C'è uno stile di scrittura per ciascuna.",
      'La firma diventa parte della pagina. Non si sposta come un commento, ma un editor di PDF può ancora cambiarla.',
      'Una firma digitale già presente perde la validità. Metti prima quella visiva e firma con il certificato per ultimo.',
      'Se ti chiedono una firma digitale, rivolgiti a un servizio che rilascia certificati.',
      'Il documento è un modulo? Prima compilalo, poi firmalo.',
    ],
  },
  name: 'Firmare PDF',
  summary: 'Disegna, scrivi o aggiungi la tua firma.',
  keywords: [
    'firma',
    'firma elettronica',
    'sigla',
    'iniziali',
    'autografo',
    'disegnare',
    'firmare documento',
  ],
  labels: {
    start: 'Firma PDF',
    working: 'Firma in corso…',
    done: 'Il tuo PDF è pronto',
    options: {},
  },
  variants: {},
};
