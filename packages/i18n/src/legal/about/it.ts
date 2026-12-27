import type { LegalText } from '../types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money = {
  without:
    'Gli annunci pagheranno questo sito. Per ora non ce ne sono. Quando ci saranno, Google saprà quale pagina hai aperto, ma gli annunci non possono leggere il tuo file.',
  withAds:
    'Gli annunci pagano questo sito. Google sa quale pagina hai aperto, ma gli annunci non possono leggere il tuo file.',
};

export const it = (ads: keyof typeof money): LegalText => ({
  title: 'Informazioni su questo sito',
  description:
    'Strumenti gratis per PDF e immagini che funzionano nel tuo browser. Chi li paga, dov’è il codice e come verificare che i tuoi file restino da te.',
  h1: 'Informazioni su questo sito',
  intro:
    '{operator} è una raccolta di strumenti gratis per PDF e immagini. Funzionano nel tuo browser, quindi i tuoi file restano sul tuo dispositivo.',
  sections: [
    {
      id: 'tools',
      heading: 'Che cosa puoi fare qui',
      body: [
        'Unire, dividere, comprimere, convertire, firmare e modificare PDF, o ridimensionare e convertire immagini. Tutti gli strumenti sono gratis, in {languages}, e non serve registrarsi.',
      ],
    },
    { id: 'money', heading: 'Chi lo paga', body: [money[ads]] },
    {
      id: 'code',
      heading: 'Il codice è aperto',
      body: [
        'Chiunque può leggere come funzionano gli strumenti. Questa pagina è stata creata da {source}, con la licenza AGPL-3.0-or-later.',
      ],
    },
    {
      id: 'check',
      heading: 'Verifica tu la privacy',
      body: [
        [
          'Apri uno strumento e aggiungi un file.',
          'Vai offline: spegni il Wi-Fi o stacca il cavo.',
          'Usa lo strumento e salva il risultato.',
        ],
        'Funziona ancora, perché il lavoro lo fa il tuo dispositivo. Per guardare più da vicino, apri la scheda della rete negli strumenti per sviluppatori del tuo browser: il tuo file non è in nessuna richiesta.',
      ],
    },
    {
      id: 'contact',
      heading: 'Contatti',
      body: [
        'Qualcosa non funziona, o ti manca uno strumento? Scrivi a {email}. Per favore, non allegare file privati.',
      ],
    },
  ],
});
