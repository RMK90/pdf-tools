import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'Da PDF a ZIP gratis - comprimere file online',
    description:
      "Converti da PDF a ZIP o riunisci file di ogni tipo in uno solo. Aggiungi una password o fai stare lo ZIP in un'email. Gratis e senza caricare nulla.",
    h1: 'Da PDF a ZIP',
    intro:
      "Riunisci PDF, foto, documenti e qualsiasi altro file in un solo ZIP. Puoi comprimere file ZIP con password, oppure farli stare in un'email.",
    howTo: [
      'Aggiungi i tuoi file, di ogni tipo.',
      'Scegli una password, se ti serve.',
      'Fai clic su Crea ZIP e scaricalo.',
    ],
    faq: [
      {
        question: 'Che cosa non può fare uno ZIP?',
        answer:
          'Da solo non riduce quasi per nulla PDF e foto, che sono già compressi. E una password da sola non nasconde i nomi dei file: per questo seleziona “Nascondi anche i nomi”.',
      },
      {
        question: 'Quale password scelgo?',
        answer:
          'Quella forte (AES-256) per tutto ciò che è privato. Windows non la apre da solo: serve un programma come 7-Zip. Quella debole si apre in Windows 10, ma si può violare.',
      },
      {
        question: "Come faccio stare lo ZIP in un'email?",
        answer:
          "In “Altre opzioni” scegli il limite della tua posta. PDF e foto perdono qualità d'immagine finché lo ZIP ci sta. Se non ci sta, nessun file cambia e puoi creare più ZIP.",
      },
      {
        question: 'I miei file vengono caricati su un server?',
        answer: 'No. Lo ZIP si crea sul tuo dispositivo, e la password resta lì.',
      },
    ],
    goodToKnow: [
      "La posta può ingrandire gli allegati del 37% lungo il percorso. Per un'email di 25 MB, quindi, lo ZIP ha al massimo 18,2 MB.",
      'Sul telefono, uno ZIP con password forte richiede una app. Sul Mac può servire un programma come Keka.',
      'I dati nascosti vengono tolti da PDF, JPG, PNG e WebP. File di Word, video e altri non vengono esaminati.',
      'I file con lo stesso nome ricevono un numero, come report (2).pdf.',
      'Fino a 1000 file e 500 MB alla volta. Aggiungi i file, non le cartelle.',
    ],
  },
  name: 'Creare uno ZIP',
  summary: "Riunisce file di ogni tipo in uno ZIP che sta in un'email.",
  keywords: [
    'comprimere file zip',
    'comprimere file',
    'creare zip',
    'zippare',
    'allegato email',
    'archivio',
    'aes',
    '7-zip',
  ],
  labels: {
    start: 'Crea ZIP',
    working: 'Compressione e controllo…',
    done: 'Il tuo ZIP è pronto',
    options: {
      password: {
        label: 'Password',
        choices: { none: 'Nessuna password', strong: 'Password forte', weak: 'Password debole' },
        hints: {
          none: 'Chiunque può aprirlo.',
          strong: 'AES-256. Windows non la apre da solo: serve un programma come 7-Zip.',
          weak: 'Si apre in Windows 10 senza altri programmi, e Windows 11 può rifiutarla. Si può violare: non va bene per file privati.',
        },
      },
      hideNames: { label: 'Nascondi anche i nomi' },
      email: {
        label: "Fallo stare in un'email",
        choices: {
          off: 'Qualsiasi dimensione',
          mb10: '10 MB',
          mb20: '20 MB',
          mb25: '25 MB',
          other: 'Altra dimensione',
        },
      },
      megabytes: { label: "Dimensione dell'email in MB" },
      thinScans: {
        label:
          'Consenti meno di 120 pixel per pollice per le scansioni: il testo piccolo può diventare difficile da leggere',
      },
      clean: { label: 'Prima togli i dati nascosti dai PDF e quelli della fotocamera dalle foto' },
    },
    says: {
      folder: 'È una cartella o non si può leggere. Aggiungi i file.',
      letters: 'Usa solo lettere inglesi, cifre e segni, al massimo 99.',
      leftTitle: 'Alcuni file hanno ancora i dati nascosti',
      leftWhy:
        "Non c'è ancora nessuno ZIP. Non è stato possibile togliere i dati nascosti da questi file:",
      'why-locked': 'Serve una password per aprirlo.',
      'why-signed': 'Ha una firma digitale, che una copia modificata perderebbe.',
      'why-kind': 'Con questo tipo di immagine qui non è possibile.',
      'why-refused': 'Non è stato possibile creare una copia senza dati nascosti.',
      leaveOut: plural('Lascia fuori questo file', 'Lascia fuori questi file'),
      asTheyAre: plural("Includilo così com'è", 'Includili così come sono'),
      packed: plural('{count} file, {size} in tutto', '{count} file, {size} in tutto'),
      'opens-none': 'Windows, macOS, iPhone e Android lo aprono senza altri programmi.',
      'opens-strong':
        'Con password forte. Per aprirlo, Windows ha bisogno di un programma come 7-Zip e un telefono di una app.',
      'opens-weak':
        'Con password debole. Windows 10 e macOS lo aprono senza altri programmi. Si può violare, quindi non farci affidamento.',
      fits: "Ci sta in un'email di {limit}.",
      tooLarge:
        "Non ci sta in un'email di {limit}. Dovrebbe avere al massimo {room}, e ha {size}. Invia meno file alla volta.",
      smaller: plural('{count} file è stato ridotto', '{count} file sono stati ridotti'),
      change: 'Da {before} a {after}, {saving} in meno',
      nothingSmaller: 'Nessun file ha dovuto essere ridotto.',
      noneSmaller: 'Nessun file è stato ridotto.',
      cleaned: plural(
        '{count} PDF o immagine è stato esaminato, e i dati nascosti trovati sono stati tolti.',
        '{count} PDF e immagini sono stati esaminati, e i dati nascosti trovati sono stati tolti.',
      ),
      others: plural(
        '{count} file di altro tipo non è stato esaminato. Può contenere dati nascosti.',
        '{count} file di altro tipo non sono stati esaminati. Possono contenere dati nascosti.',
      ),
      packedAsTheyWere: 'Inclusi con i loro dati nascosti',
      wereLeftOut: 'Lasciati fuori',
      twoSteps:
        'I nomi sono nascosti. Si apre in due passaggi: estrai con la password lo ZIP al suo interno, poi apri quello.',
      sizeTitle: 'Non sta in una sola email',
      sizeWhy:
        "Non c'è ancora nessuno ZIP, e nessun file è stato ridotto. Per un'email di {limit}, uno ZIP può avere {room}. Con ogni file ridotto al minimo avrebbe {least}.",
      tooLargeAlone: plural(
        "Questo file è troppo grande per un'email da solo, anche ridotto al minimo. Più ZIP non servono, quindi resta fuori:",
        "Questi file sono troppo grandi per un'email da soli, anche ridotti al minimo. Più ZIP non servono, quindi restano fuori:",
      ),
      mustShrink: plural(
        'Perché gli ZIP ci stiano bisogna ridurre questo file:',
        'Perché gli ZIP ci stiano bisogna ridurre questi file:',
      ),
      scansKept:
        'Le scansioni mantengono almeno 120 pixel per pollice. Puoi cambiarlo in “Altre opzioni”.',
      sendSeveral: plural("Crea {count} ZIP per l'email", 'Crea {count} ZIP, uno per ogni email'),
      sendOne: plural("Includilo così com'è, {size}", 'Tutto in un solo ZIP, {size}'),
      severalDone: plural('Il tuo ZIP è pronto', 'I tuoi {count} ZIP sono pronti'),
      eachFits: plural(
        "Ci sta in un'email di {limit}.",
        "Ogni ZIP sta in un'email di {limit}. Inviane uno per email.",
      ),
      stayedOut: plural(
        "In nessuno ZIP, perché troppo grande per un'email",
        "In nessuno ZIP, perché troppo grandi per un'email",
      ),
      changeScans:
        'Da {before} a {after}, {saving} in meno. Le sue scansioni hanno ora {dpi} pixel per pollice.',
      saveAll: plural('Salva lo ZIP', 'Salva tutti i {count} ZIP'),
      mayAsk: 'Il browser può chiedere se consentire più download.',
      oneOf: 'file {number} di {total}.zip',
    },
  },
  variants: {},
};
