import type { PageContent } from '../types.ts';

/** See the English file, and "ID photos" in docs/KEYWORDS.md. */
export const idPhotoPages: Readonly<Record<string, PageContent>> = {
  'id-photo': {
    title: 'Ritagliare una fototessera online gratis - 35 x 45 mm',
    description:
      "Ritaglia una fototessera nella misura giusta per passaporto, carta d'identità o patente: scegli il documento, sposta la cornice e salva. Gratis.",
    h1: 'Ritagliare una fototessera',
    summary: 'Per documenti, visti e moduli, in millimetri o pixel esatti.',
    intro:
      'Fai una fototessera digitale da una tua foto: scegli paese e documento, sposta la cornice e salva. Ottieni 35 x 45 mm esatti, oppure la misura di un altro paese.',
    howTo: [
      'Aggiungi una foto, poi scegli paese e documento.',
      'Sposta la cornice su testa e spalle.',
      'Fai clic su Ritaglia immagine e scarica.',
    ],
    keywords: [
      'fototessera dimensioni',
      'foto tessera misura',
      'fototessera online gratis',
      'fototessera digitale',
      'foto tessera',
    ],
    details: {
      heading: 'Dimensioni della fototessera per documento',
      note: 'Lette sui siti della Polizia di Stato e del Ministero, dicembre 2026. “Misure per paese”, sopra lo strumento, porta agli altri paesi e regioni.',
      items: [
        {
          name: 'Passaporto',
          text: '35 x 45 mm su sfondo bianco. Il viso copre il 70-80% della foto, dalla base del mento alla fronte.',
        },
        {
          name: "Carta d'identità elettronica",
          text: '35 mm di larghezza e almeno 45 di altezza, su sfondo chiaro. Porti la foto stampata al Comune, scattata da non più di 6 mesi.',
        },
        {
          name: 'Patente',
          text: "Di solito la foto tessera ha la stessa misura, 35 x 45 mm. Non l'abbiamo letta su una pagina del Ministero: controlla con la Motorizzazione.",
        },
      ],
      next: {
        text: 'Parti per gli Stati Uniti? Vai a {page}.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: 'Posso fare la fototessera da solo?',
        answer:
          "Le pagine italiane su passaporto e carta d'identità chiedono misure e sfondo, non un fotografo. Decide però l'ufficio, quindi chiedi prima se hai dubbi.",
      },
      {
        question: 'Quanti pixel ha una fototessera?',
        answer: '35 x 45 mm sono 413 x 531 pixel a 300 dpi. Il file viene salvato proprio così.',
      },
      {
        question: 'Lo strumento rende bianco lo sfondo?',
        answer:
          "No, lo sfondo resta com'è. Mettiti davanti a una parete chiara e liscia, con la luce del giorno di fronte.",
      },
      {
        question: 'Come stampo più fototessere su un foglio?',
        answer:
          'Apri “Foglio da stampare” sotto il risultato e scegli 10 x 15 cm o A4. Stampa al 100%, altrimenti le foto escono più piccole.',
      },
      {
        question: 'La mia fototessera viene caricata sul sito?',
        answer: 'No. Il browser la ritaglia e la foto resta sul tuo dispositivo.',
      },
    ],
    goodToKnow: [
      'Per alcuni documenti due linee mostrano dove va la testa. Lo strumento non guarda il viso.',
      'In “Altre opzioni” scrivi le misure del tuo modulo, un peso minimo e massimo, oppure ritagli una firma.',
      'Ricevi un JPG senza i dati del luogo e della fotocamera.',
    ],
  },
  'us-visa': {
    title: 'Foto visto USA 5x5 cm - ritagliare gratis online',
    description:
      'Foto per il visto americano in 2 x 2 pollici o 600 x 600 pixel: metti la testa tra le linee e salva un file sotto i 240 KB. Gratis, nel browser.',
    h1: 'Ritagliare una foto per il visto USA',
    intro:
      'La foto per il visto americano è quadrata: 2 x 2 pollici, circa 5x5 cm. Ritaglia la tua gratis per la stampa o per il modulo DS-160, con due linee per la testa.',
    howTo: [
      'Aggiungi una foto su sfondo bianco.',
      'Metti la testa tra le due linee.',
      'Fai clic su Ritaglia immagine e salva il JPG.',
    ],
    keywords: [
      'foto visto americano',
      'foto visto usa dimensioni',
      'foto visto usa gratis',
      'ds-160',
    ],
    details: {
      heading: 'Dimensioni della foto per il visto USA',
      note: "Dalle pagine sulle foto del Dipartimento di Stato e dalle istruzioni dell'USCIS, dicembre 2026.",
      items: [
        {
          name: 'Su carta',
          text: '51 x 51 mm, con 25-35 mm dal mento alla sommità della testa. Lo sfondo è bianco o quasi bianco.',
        },
        {
          name: 'Nel modulo DS-160',
          text: "Un JPG quadrato da 600 x 600 a 1200 x 1200 pixel e al massimo 240 KB. La testa occupa dal 50 al 69% dell'altezza.",
        },
        {
          name: 'Per la green card',
          text: 'Il modulo I-485 chiede due foto identiche a colori di 2 x 2 pollici, su carta sottile e lucida, senza ritocchi.',
        },
      ],
      next: {
        text: 'Per un altro paese o documento vedi {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: 'Il consolato prende una foto fatta da me?',
        answer:
          "Su ogni foto decide l'ambasciata o il consolato. Questa pagina regola solo misura, pixel e peso del file. Non giudica né il viso né lo sfondo.",
      },
      {
        question: 'Va bene la fototessera italiana per il visto USA?',
        answer:
          'No. Misura 35 x 45 mm e non è quadrata. Parti dalla foto originale intera e ritagliala qui di nuovo.',
      },
      {
        question: 'Che cosa faccio se il modulo rifiuta il file?',
        answer:
          'Scegli “Visto, richiesta online” tra i documenti. La foto viene salvata a 600 x 600 pixel e al massimo 240 KB.',
      },
      {
        question: 'La foto del visto viene caricata da qualche parte?',
        answer: 'No. Tutto avviene nel tuo browser e la foto resta a te.',
      },
    ],
    goodToKnow: [
      "Una foto con meno di 600 pixel va ingrandita e risulta sfocata. Usa l'originale della fotocamera.",
      'Spegni il filtro bellezza del telefono prima di scattare.',
      'Per la carta, “Foglio da stampare” sotto il risultato mette sei foto su una stampa di 4 x 6 pollici. Stampala al 100% e senza bordi.',
    ],
  },
};
