import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'Da PDF a ZIP gratis - comprimere file online',
    description:
      "Converti da PDF a ZIP o riunisci file di ogni tipo in uno solo. Aggiungi una password o fai stare lo ZIP in un'email. Gratis e senza caricare nulla.",
    h1: 'Da PDF a ZIP',
    intro:
      "Riunisci PDF, foto e qualsiasi altro file in un solo ZIP. Aggiungi una password o riduci i file perché stiano in un'email.",
    howTo: [
      'Aggiungi i tuoi file, di ogni tipo.',
      'Scegli una password, se ti serve.',
      'Fai clic su Crea ZIP e scaricalo.',
    ],
    faq: [
      {
        question: 'Che cosa non può fare uno ZIP?',
        answer:
          'Riduce pochissimo PDF e foto, che sono già compressi. E la password non nasconde i nomi dei file, a meno che tu non selezioni “Nascondi anche i nomi dei file”.',
      },
      {
        question: 'Quali programmi aprono uno ZIP con password?',
        answer:
          'Su Windows un programma come 7-Zip: Windows da solo non riesce ad aprirlo. Sul telefono una app. Sul Mac può servire un programma come Keka.',
      },
      {
        question: 'Come comprimere file ZIP da inviare per email?',
        answer:
          "In “Altre opzioni” scegli il limite della tua posta. PDF e foto perdono qualità d'immagine finché lo ZIP ci sta. Se non è possibile, nessun file viene modificato e puoi creare più ZIP.",
      },
      {
        question: 'I miei file vengono caricati su un server?',
        answer: 'No. Lo ZIP si crea sul tuo dispositivo, e la password resta lì.',
      },
    ],
    goodToKnow: [
      "Gli allegati possono crescere del 37% durante l'invio. Per un limite di 25 MB, quindi, lo ZIP ha al massimo 18,2 MB.",
      'La password può avere fino a 99 lettere inglesi, cifre e simboli. Con altre lettere i programmi si comportano in modo diverso.',
      'I dati nascosti vengono rimossi da PDF, JPG, PNG e WebP. File di Word, video e altri non vengono esaminati.',
      'I nomi duplicati ricevono un numero, come report (2).pdf.',
      'Fino a 1000 file e 500 MB alla volta. Aggiungi i file, non le cartelle.',
    ],
  },
  name: 'Creare uno ZIP',
  summary: 'Riunisce i tuoi file in un solo ZIP.',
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
        choices: { none: 'Senza password', aes: 'Con password' },
        hints: {
          none: 'Chiunque può aprirlo.',
          aes: 'AES-256. Per aprirlo serve un programma come 7-Zip su Windows e una app sul telefono.',
        },
      },
      hideNames: { label: 'Nascondi anche i nomi dei file' },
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
      megabytes: { label: "Limite dell'email in MB" },
      thinScans: {
        label:
          'Consenti meno di 120 pixel per pollice per le scansioni: il testo piccolo può diventare difficile da leggere',
      },
      clean: { label: 'Rimuovi i dati nascosti dai PDF e quelli della fotocamera dalle foto' },
    },
    says: {
      folder: 'È una cartella o non si può leggere. Aggiungi i file.',
      letters: 'Usa solo lettere inglesi, cifre e simboli, al massimo 99.',
      leftTitle: 'Alcuni file hanno ancora dati nascosti',
      leftWhy:
        'Non è ancora stato creato nessuno ZIP. Non è stato possibile rimuovere i dati nascosti da questi file:',
      'why-locked': 'Serve una password per aprirlo.',
      'why-signed': 'Ha una firma digitale, che andrebbe persa.',
      'why-kind': 'Questo formato di immagine non è supportato.',
      'why-refused': 'Non è stato possibile creare una copia senza dati nascosti.',
      leaveOut: plural('Lascia fuori questo file', 'Lascia fuori questi file'),
      asTheyAre: plural('Aggiungilo senza modifiche', 'Aggiungili senza modifiche'),
      packed: plural('{count} file, {size} in tutto', '{count} file, {size} in tutto'),
      'opens-none': 'Windows, macOS, iPhone e Android lo aprono senza altri programmi.',
      'opens-aes':
        'Ha una password (AES-256). Per aprirlo serve un programma come 7-Zip su Windows e una app sul telefono.',
      fits: "Ci sta in un'email di {limit}.",
      tooLarge:
        "Non ci sta in un'email di {limit}. Lo ZIP ha {size} e può avere al massimo {room}. Invia meno file alla volta.",
      smaller: plural('{count} file è stato ridotto', '{count} file sono stati ridotti'),
      change: 'Da {before} a {after}, {saving} in meno',
      nothingSmaller: 'Non è stato necessario ridurre nessun file.',
      noneSmaller: 'Nessun file è stato ridotto.',
      cleaned: plural(
        '{count} PDF o immagine è stato esaminato, e i dati nascosti trovati sono stati rimossi.',
        '{count} PDF e immagini sono stati esaminati, e i dati nascosti trovati sono stati rimossi.',
      ),
      others: plural(
        '{count} file di altro tipo non è stato esaminato. Può contenere dati nascosti.',
        '{count} file di altro tipo non sono stati esaminati. Possono contenere dati nascosti.',
      ),
      packedAsTheyWere: 'Aggiunti con i loro dati nascosti',
      wereLeftOut: 'Lasciati fuori',
      twoSteps:
        'I nomi dei file sono nascosti. Per aprirlo, estrai con la password lo ZIP al suo interno, poi apri quello.',
      sizeTitle: 'Non sta in una sola email',
      sizeWhy:
        "Non è ancora stato creato nessuno ZIP, e nessun file è stato modificato. Per un'email di {limit} può avere al massimo {room}. Anche con ogni file ridotto al minimo avrebbe {least}.",
      tooLargeAlone: plural(
        "Questo file è troppo grande per un'email, anche ridotto al minimo. Creare più ZIP non aiuta, quindi resterebbe fuori:",
        "Questi file sono troppo grandi per un'email, anche ridotti al minimo. Creare più ZIP non aiuta, quindi resterebbero fuori:",
      ),
      mustShrink: plural(
        "Per farlo stare in un'email bisogna ridurre questo file:",
        "Per farli stare in un'email bisogna ridurre questi file:",
      ),
      scansKept:
        'Le scansioni mantengono almeno 120 pixel per pollice. Puoi cambiarlo in “Altre opzioni”.',
      sendSeveral: plural("Crea {count} ZIP per l'email", 'Crea {count} ZIP, uno per ogni email'),
      sendOne: plural('Aggiungilo senza modifiche, {size}', 'Crea comunque un solo ZIP, {size}'),
      severalDone: plural('Il tuo ZIP è pronto', 'I tuoi {count} ZIP sono pronti'),
      eachFits: plural(
        "Ci sta in un'email di {limit}.",
        "Ogni ZIP sta in un'email di {limit}. Inviane uno per email.",
      ),
      stayedOut: plural(
        "Lasciato fuori, perché troppo grande per un'email",
        "Lasciati fuori, perché troppo grandi per un'email",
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
