import type { Locale } from '@pdf-tools/i18n';

/** How this site writes in each language, see "Writing" in docs/KEYWORDS.md. For the tests only. */
export interface WritingRules {
  /**
   * Words that sell, and words that people do not use for what they mean. They are banned as praise of
   * the tool, not in their plain sense: "einfache Tabelle", or "simplement" for "only" (owner, S31).
   * A text that needs such a sense makes the pattern narrower.
   */
  readonly banned: RegExp;
  /** In the one question about privacy, and in no other. */
  readonly privacy: RegExp;
  readonly ads: RegExp;
  /**
   * Says how a result looks. What came out of measuring examples is typical, not promised: every file
   * is different. Such a sentence has a word of "typical", or says what the size suits.
   */
  readonly outcomes: RegExp;
  readonly typical: RegExp;
  /** How a text names something on the screen. The group is the name. */
  readonly quoted: RegExp;
  /** Where steps name a button without quotation marks. The group begins with its name. */
  readonly clicked?: RegExp;
  /**
   * What the tool that looks for hidden data never says: a verdict on the file, a word of programs
   * that look for viruses, or that somebody hid something on purpose.
   */
  readonly verdicts: RegExp;
  /** What the tool that reads scans never says of itself: how right it is, or that it reads them all. */
  readonly promises: RegExp;
  /** Writing by hand. Only the answer on what cannot be read speaks of it. */
  readonly byHand: RegExp;
  /** The rules of S43, see "How a text sounds" in docs/LANGUAGES.md. */
  readonly plain: PlainRules;
  readonly limits: Limits;
}

/** What keeps a text short and in the words of the trade. */
export interface PlainRules {
  /** In an intro: a search phrase with "this" before it, a question, "in one click". */
  readonly woven: RegExp;
  /** That nothing is uploaded. The line below the file field says it, and one question. */
  readonly uploads: RegExp;
  /** The name of a language, where it is neither a limit nor a difference. */
  readonly languages: RegExp;
  /** Words that nobody of the trade uses for what they mean, each with a better one in the document. */
  readonly stiff: RegExp;
  /** Long forms, in a language whose people write the short ones. */
  readonly longForms?: RegExp;
}

/** In words and in characters. A language that needs more of them for the same says so. */
interface Limits {
  readonly steps: number;
  readonly stepWords: number;
  readonly answerWords: number;
  readonly lineWords: number;
  readonly lines: number;
  readonly leastWords: number;
  readonly title: number;
  readonly description: readonly [least: number, most: number];
  /** The line below the name of a tool, in characters. */
  readonly summary: number;
  /** An intro says what the tool does, and what sets it apart. */
  readonly introSentences: number;
}

const LIMITS: Limits = {
  steps: 3,
  stepWords: 14,
  answerWords: 35,
  lineWords: 28,
  lines: 5,
  leastWords: 180,
  title: 60,
  description: [120, 155],
  summary: 60,
  introSentences: 2,
};

/** Found in no text. The rules of a language that nobody has filled in yet. */
const NOTHING = /(?!)/;
const OPEN: PlainRules = { woven: NOTHING, uploads: NOTHING, languages: NOTHING, stiff: NOTHING };
/** Whether the texts of a language still wait for these rules. */
export const isOpen = (locale: Locale): boolean => writingRules[locale].plain === OPEN;

export const writingRules: Readonly<Record<Locale, WritingRules>> = {
  en: {
    banned:
      /\b(easily|simply|seamless(ly)?|effortless(ly)?|powerful|pictures?|gr[ae]y|declines?|dots per inch)\b/i,
    privacy: /\b(uploaded|offline)\b/i,
    ads: /\bads?\b/i,
    outcomes:
      /\b(stays?|clear|sharp|readable|easy to read|hardly|enough|difference|keeps?|room|print)\b/i,
    typical: /\busually\b/i,
    quoted: /“([^”]+)”/g,
    clicked: /\b(?:Click|Tap) ([A-Z][^.]*)/g,
    verdicts:
      /\b(safe(ly|ty)?|secure|harmless|anti-?virus|malware|threats?|infected|scan(s|ned|ning)? for|(is|are|looks?) clean|all clear|on purpose|deliberate(ly)?|intentional(ly)?)\b/i,
    promises:
      /\b(accura\w*|perfect\w*|exact\w*|flawless\w*|error-free|(every|any|all) languages?)\b/i,
    byHand: /hand-?writ/i,
    plain: {
      woven:
        /\?|\bin one (?:go|click|step)\b|\bone click away\b|\bthis (?:free |online )?(?:PDF|photo|image|2x2)\b[^.]*\b(?:tool|diff|editor|filler|viewer|converter|compressor)\b|\b(?:editor|filler|viewer|finder)\b/i,
      uploads: /\buploaded\b|\bleaves? your (?:device|browser|computer)\b/i,
      languages: /\b(?:English|Arabic|Western)\b/,
      stiff: new RegExp(
        [
          "\\b(?:take|takes|taken|taking|took)\\b(?![^.?!]*\\brun out)[^.?!]{0,30}\\bout\\b|\\bdid(?:n't| not) come out\\b|comes? along\\b",
          "password doesn't fit|equal names|\\bhead rows?\\b|\\btaken for a|\\btake over\\b|text to take\\b|\\bby itself\\b",
          '\\b(?:other|joined|wrong|strange) signs?\\b|\\b(?:lies|lie|lying) on (?:its|their) sides?\\b|turn (?:it|them) first',
          '\\bpack(?:s|ed|ing)?\\b|\\bhonest\\b|only the language is loaded|pick other letters|\\bfor good\\b',
          'things? in this file|what can tell something',
        ].join('|'),
        'i',
      ),
      longForms:
        /\b(?:cannot|can not|(?:could|do|does|did|is|are|was|were|will|would|should|has|have|had) not)\b/i,
    },
    limits: LIMITS,
  },
  ar: {
    banned: /(?<!\p{L})(بسهولة|ببساطة|بسلاسة|بلا عناء|ترفض الأداة|لا تقبل الأداة)(?!\p{L})/u,
    privacy: /(تُرفع|يُرفع|بدون إنترنت|دون إنترنت)/,
    ads: /إعلان/,
    outcomes:
      /(?<!\p{L})[وف]?(يبقى|تبقى|بقاء|بقائها|واضحة?|حادة|مقروء|صالحة?|تصلح|يكاد|يكفي|فرق|تحتفظ|يتسع|الاحتفاظ)/u,
    typical: /عادةً/,
    quoted: /«([^»]+)»/g,
    verdicts:
      /(?<!\p{L})[وفبل]?(ال)?(آمنة?|آمنًا|سليمة?|خالٍ|خالية|غير ضارة?|برمجيات خبيثة|خبيثة?|تهديد(ات)?|مضاد|مصابة?|ملف نظيف|عمدًا|متعمدة?|عن قصد)(?!\p{L})/u,
    promises: /دقيق|دقة|مثالي|خالٍ من الأخطاء|بلا أخطاء|(كل|جميع) اللغات|(?<!\p{L})أي لغة/u,
    byHand: /خط اليد|بخط يد|مكتوبة? يدوي/,
    plain: {
      woven: /؟|بضغطة (?:زر|واحدة)|بنقرة (?:زر|واحدة)|دفعة واحدة|هذه الأداة/,
      uploads: /(?<!\p{L})[وف]?لا (?:تُرفع|يُرفع)|لن (?:تُرفع|يُرفع)/u,
      languages: /الإنجليزي|بالعربية/,
      stiff: new RegExp(
        [
          '(?<!\\p{L})[ولفب]*(?:إخراج|أخرج|تُخرج|يُخرج|أُخرجت?|أُخرج)(?!\\p{L})',
          'كلمة المرور لا (?:تناسب|تفتح)|أسماء متساوية|علامات أخرى|على جانبها|أدرها أولًا',
          'لا نص لأخذه|أخذ (?:صفحات|الجداول)|تبدأ القراءة وحدها|لا يُحمَّل إلا اللغة|حروفًا أخرى لها',
          'مرزوم|لم يُحزم|احزم|(?:شيئًا|أشياء) في هذا الملف|ما قد يكشف شيئًا',
        ].join('|'),
        'u',
      ),
    },
    limits: LIMITS,
  },
  es: {
    // The first line sells. The second is said on one side of the ocean only, or is not "tú".
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        'fácil(?:es|mente)?|(?:simple|sencilla|cómoda|rápida)mente|sin (?:esfuerzo|complicaciones)|en segundos|potentes?|intuitiv[oa]s?|perfect[oa]s?|al instante|de forma (?:sencilla|rápida)',
        'ordenador(?:es)?|computador(?:a|as|es)?|móvil(?:es)?|celular(?:es)?|ficheros?|vosotros|ustedes|usted|haga clic|seleccione|pulse|cliquea|pincha',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    privacy: /(?<!\p{L})(se suben?|sin conexión)(?!\p{L})/iu,
    ads: /(?<!\p{L})(anuncios?|publicidad)(?!\p{L})/iu,
    outcomes:
      /(?<!\p{L})(quedan?|nítid[oa]s?|clar[oa]s?|legibles?|leerse|verse|apenas|suficientes?|diferencias?|conservan?|caben|imprimir)(?!\p{L})/iu,
    typical: /(?<!\p{L})(normalmente|suelen?)(?!\p{L})/iu,
    quoted: /“([^”]+)”/g,
    clicked: /(?<!\p{L})(?:Haz clic en|Toca) (\p{Lu}[^.]*)/gu,
    verdicts:
      /(?<!\p{L})(segur[oa]s?|seguridad|inofensiv[oa]s?|antivirus|malware|amenazas?|infectad[oa]s?|(está|están) limpi[oa]s?|archivo limpio|a propósito|intencionad[oa]s?|intencionadamente|adrede)(?!\p{L})/iu,
    promises:
      /(?<!\p{L})(precis\p{L}*|exact\p{L}*|perfect\p{L}*|sin errores|(todos los|cualquier) idiomas?)(?!\p{L})/iu,
    byHand: /manuscrit|a mano/i,
    plain: {
      woven:
        /[¿?]|(?<!\p{L})(?:de una (?:sola )?vez|(?:con|a|en) un (?:solo )?clic|est[ea] (?:herramienta|editor|convertidor|compresor|visor|página)|editor|convertidor|compresor|visor|buscador)(?!\p{L})/iu,
      uploads: /(?<!\p{L})(?:no|nunca) se suben?(?!\p{L})|sin subir/iu,
      languages: /(?<!\p{L})(?:español|castellano|ingl[eé]s|árabes?)(?!\p{L})/iu,
      stiff: new RegExp(
        [
          '(?:otros|cada) signos?(?!\\p{L})|signos (?:raros|extraños)|letras (?:ilegibles|que el PDF no)|no nombra',
          'filas de títulos|(?:siguen|quedan) a la vista|tom(?:arse|ad[oa]) por una?(?!\\p{L})|puede recibir',
          'qué pasar|qué no puede pasar|que pasar(?!\\p{L})|no da texto|calidad que cabe|nombres iguales',
          'contraseña no (?:encaja|abre)|páginas (?:volvieron|salen)|terminaci(?:ón|ones)(?!\\p{L})',
          '(?:menos )?cosas? en este archivo|algo sobre personas|tumbada|se van con ella',
        ].join('|'),
        'iu',
      ),
    },
    limits: LIMITS,
  },
  de: {
    // The first line sells. The second is for one country only, or not "Sie". The third is English.
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        'einfach|kinderleicht|mühelos\\p{L}*|spielend|problemlos\\p{L}*|bequem\\p{L}*|blitzschnell\\p{L}*|im Handumdrehen|in Sekunden(?:schnelle)?|leistungsstark\\p{L}*|intuitiv\\p{L}*|perfekt\\p{L}*|nahtlos\\p{L}*',
        'du|dein\\p{L}*|dir|dich|klicke|tippe|heuer|Natel|grösse\\p{L}*|schliessen|weiss|parkieren',
        'Files|uploaden|downloaden|mergen|croppen|Passcode',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    privacy: /hochgeladen|offline/i,
    ads: /Werbung|Werbeanzeige/,
    outcomes:
      /(?<!\p{L})(bleib(?:t|en)|klar|scharf|lesbar|lesen|kaum|reich(?:t|en)|Unterschiede?|behält|behalten|Platz|drucken)(?!\p{L})/iu,
    typical: /(?<!\p{L})(meist|meistens|normalerweise|in der Regel)(?!\p{L})/iu,
    // Buttons too stand in quotation marks: every noun has a capital, so nothing else shows a name.
    quoted: /„([^“]+)“/g,
    verdicts:
      /(?<!\p{L})(sicher\p{L}*|unbedenklich\p{L}*|harmlos\p{L}*|ungefährlich\p{L}*|antivir\p{L}*|malware|schadsoftware|bedrohung\p{L}*|infiziert\p{L}*|(ist|sind) sauber|absichtlich\p{L}*|mit Absicht|bewusst)(?!\p{L})/iu,
    promises:
      /(?<!\p{L})(genau\p{L}*|präzis\p{L}*|exakt\p{L}*|perfekt\p{L}*|fehlerfrei\p{L}*|(jede|alle|allen) Sprachen?)(?!\p{L})/iu,
    byHand: /handschrift|von Hand/i,
    plain: {
      woven: new RegExp(
        [
          '\\?',
          '(?<!\\p{L})(?:(?:mit|per) (?:nur )?einem (?:einzigen )?(?:Klick|Schritt)|mit wenigen Klicks|in einem (?:Schritt|Rutsch|Durchgang|Zug)|nur einen Klick entfernt)(?!\\p{L})',
          '(?<!\\p{L})(?:dies(?:e[rsmn]?)|unser(?:e[rsmn]?)?) [^.]*(?:Tool|Editor|Konverter|Rechner)(?!\\p{L})',
          '(?<!\\p{L})(?:Hier können Sie|PDF-(?:Editor|Konverter|Betrachter)|Online-Tool)(?!\\p{L})',
        ].join('|'),
        'iu',
      ),
      uploads:
        /hochgeladen|(?<!\p{L})(?:ohne|kein) Hochladen|(?<!\p{L})verl(?:ässt|assen) (?:Ihr|den|das|nie)\p{L}*/iu,
      languages: /(?<!\p{L})(?:deutsch|englisch|arabisch|westlich)\p{L}*/iu,
      stiff: new RegExp(
        [
          '(?<!\\p{L})(?:kommt|kommen|kam|kamen) (?:\\p{L}+ ){0,4}(?:mit|heraus|zurück)(?!\\p{L})',
          '(?<!\\p{L})(?:nimmt|nehmen|nehme) (?:Sie |ich |das Tool )?(?:\\p{L}+ ){0,4}heraus(?!\\p{L})|(?<!\\p{L})(?:herausnehmen|herausgenommen|herauskommen)(?!\\p{L})',
          'Passwort passt nicht|gleiche Namen|für eine Tabelle (?:ge)?halten|bleib(?:t|en) im Blick',
          'nicht benennt|unlesbaren? Buchstaben|durchsichtig|andere Zeichen (?:dafür|stattdessen)|(?<!\\p{L})ganze Seiten übernehmen',
          'Text zum Übernehmen|nicht übernehmen kann|(?<!\\p{L})liegt auf der Seite|erst drehen',
          '(?<!\\p{L})(?:ganz von selbst|ein für alle Mal|wirklich weg|Werkzeuge?n?|Dinge in dieser Datei|etwas verraten)(?!\\p{L})',
        ].join('|'),
        'iu',
      ),
    },
    limits: LIMITS,
  },
  it: {
    // The first line sells. The second is said in Switzerland only, is English for no reason, or is "Lei".
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        "facil(?:e|i|mente)|(?:semplice|comoda|rapida|veloce|perfetta)mente|senza (?:sforzo|fatica|complicazioni)|in (?:pochi )?secondi|in un attimo|potent[ei]|intuitiv[oaie]|perfett[oaie]|all['’]istante|in modo (?:semplice|rapido)",
        'natel|classator[ei]|formular(?:io|i)|files|upload(?:are)?|downloadare|settare|editare|device|(?<!\\{)tool|clicca(?:re|te)?|faccia clic|clicchi|scelga|inserisca|prema',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    privacy: /(?<!\p{L})(caricat[oaie]|senza connessione)(?!\p{L})/iu,
    ads: /(?<!\p{L})(annunci(?:o)?|pubblicità)(?!\p{L})/iu,
    outcomes:
      /(?<!\p{L})(nitid[oaie]|chiar[oaie]|leggibil[ei]|leggono|appena|abbastanza|differenz[ae]|uguali|mantien[ei]|mantengono|stampa)(?!\p{L})/iu,
    typical: /(?<!\p{L})(di solito|in genere)(?!\p{L})/iu,
    quoted: /“([^”]+)”/g,
    clicked: /(?<!\p{L})(?:Fai clic su|Tocca) (\p{Lu}[^.]*)/gu,
    verdicts:
      /(?<!\p{L})(sicur[oaie]|sicurezza|innocu[oaie]|antivirus|malware|minacc(ia|e)|infett[oaie]|(è|sono) pulit[oaie]|file pulito|apposta|di proposito|intenzional(e|i|mente))(?!\p{L})/iu,
    promises:
      /(?<!\p{L})(precis\p{L}*|accurat\p{L}*|esatt\p{L}*|perfett\p{L}*|senza errori|(tutte le|ogni|qualsiasi) lingu[ae])(?!\p{L})/iu,
    byHand: /manoscritt|a mano|calligrafia/i,
    plain: {
      woven:
        /\?|(?<!\p{L})(?:in una (?:sola )?volta|nello stesso passaggio|(?:con|in|a) un (?:solo |unico )?clic|quest[oa] (?:strumento|editor|convertitore|pagina)|editor|convertitore|compressore|visualizzatore)(?!\p{L})/iu,
      uploads:
        /(?<!\p{L})(?:non (?:viene|vengono|è|sono) caricat[oaie]|senza caricare|nessun caricamento)(?!\p{L})/iu,
      languages: /(?<!\p{L})(?:italiano|inglese|arab[oaie])(?!\p{L})/iu,
      stiff: new RegExp(
        [
          '(?:altri segni|ogni segno)(?!\\p{L})|segni strani|lettere (?:illeggibili|che il PDF non)|non (?:dice|indicano) a qual[ei]',
          'righe di titoli|restano visibili|Word non può ricevere|testo da prendere|cosa (?:prendere|non riesce a passare)',
          'non dà testo|qualità che ci sta|nomi uguali|pagine (?:sono tornate|escono)|non è tornato nulla|escono (?:dritte|giuste)',
          'solo la fine del nome|tolti con lei|cos[ae] in questo file|qualcosa su persone|interessa di rado',
        ].join('|'),
        'iu',
      ),
    },
    limits: LIMITS,
  },
  fr: {
    // The first line sells. The second is said in one country only, is English, or is not "vous".
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        "facile(?:s|ment)?|(?:tout|très) simplement|rapidement|aisément|sans (?:effort|peine|souci)|en (?:quelques|un seul|un) (?:secondes?|clics?)|instantanément|puissante?s?|intuiti(?:f|ve)s?|parfaite?(?:s|ment)?|d'un simple clic",
        'courriels?|télévers\\p{L}*|cellulaires?|GSM|natel|septante|huitante|nonante|upload\\p{L}*|digita(?:le?s?|ux)|supportée?s?|PDFs|tu|toi|tes',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    privacy: /(?<!\p{L})(sur un serveur|hors ligne)(?!\p{L})/iu,
    ads: /(?<!\p{L})(annonces?|publicités?)(?!\p{L})/iu,
    outcomes:
      /(?<!\p{L})(restent?|nette?s?|claire?s?|lisibles?|à peine|suffi(?:t|sent|sante?s?)|assez|différences?|gardent?|imprimer|tien(?:t|nent) (?:dans|bien))(?!\p{L})/iu,
    typical: /(?<!\p{L})(en général|d'habitude)(?!\p{L})/iu,
    quoted: /«\u202F([^»]+)\u202F»/g,
    clicked: /(?<!\p{L})(?:Cliquez sur|Touchez) (\p{Lu}[^.]*)/gu,
    verdicts:
      /(?<!\p{L})(sûre?s?|sécurisée?s?|sécurité|inoffensi(f|ve)s?|antivirus|malwares?|logiciels? malveillants?|menaces?|infectée?s?|(est|sont) propres?|fichier propre|exprès|volontairement|intentionnel(le)?(s|ment)?)(?!\p{L})/iu,
    promises:
      /(?<!\p{L})(précis\p{L}*|exact\p{L}*|parfait\p{L}*|sans (?:faute|erreur)s?|toutes les langues|n'importe quelle langue)(?!\p{L})/iu,
    byHand: /manuscrit|à la main/i,
    plain: {
      woven: new RegExp(
        [
          '\\?',
          "(?<!\\p{L})(?:(?:en|d'|à) ?un (?:seul |simple )?clic|en une (?:seule )?(?:fois|étape)|d'un (?:seul )?coup)(?!\\p{L})",
          '(?<!\\p{L})(?:cet|cette|ce|notre) [^.]*(?:outil|éditeur|convertisseur|visionneuse)(?!\\p{L})',
          '(?<!\\p{L})(?:Ici, vous pouvez|(?:éditeur|convertisseur|lecteur|visionneuse) (?:de )?PDF|outil en ligne)(?!\\p{L})',
        ].join('|'),
        'iu',
      ),
      uploads:
        /(?<!\p{L})(?:(?:n'est|ne sont|n'en est) (?:pas |jamais )?envoyée?s?|sans (?:rien )?envo(?:i|yer)|ne quitte(?:nt)? (?:pas|jamais))(?!\p{L})/iu,
      languages: /(?<!\p{L})(?:français|anglais|arabe|occidenta)\p{L}*/iu,
      stiff: new RegExp(
        [
          '(?<!\\p{L})(?:sort(?:ent|ir|i[es]?|is)?) (?:\\p{L}+ ){0,2}(?:mal|pages?|dans le bon sens|du PDF)(?!\\p{L})|(?<!\\p{L})(?:mal|pas) sorti(?:e?s?|r)(?!\\p{L})',
          'Que prendre|prendre des pages entières|(?:à|pas|peut) reprendre|passer pour un tableau|(?<!\\p{L})restent en vue(?!\\p{L})',
          'ne nomme pas|lettres? illisibles?|(?<!\\p{L})(?:autres|drôles de) signes(?!\\p{L})|noms égaux|mot de passe ne (?:va|convient) pas',
          "(?<!\\p{L})(?:pour de bon|toutes? seules?|une fois pour toutes|page couchée|(?:une|des|\\{count\\}) choses?|n'est pas nettoyé|révéler quelque chose)(?!\\p{L})",
        ].join('|'),
        'iu',
      ),
    },
    limits: LIMITS,
  },
  pt: {
    // The first line sells. The second is said in Portugal only.
    banned: new RegExp(
      `(?<!\\p{L})(?:${[
        'fácil|fáceis|facilmente|(?:simples|rapida|instantanea|tranquila)mente|sem (?:esforço|complicação|complicações)|em segundos|num instante|poderos[oa]s?|intuitiv[oa]s?|perfeit[oa]s?|de forma (?:simples|fácil|rápida)',
        'ficheiros?|utilizador(?:es)?|descarreg\\p{L}*|ecrãs?|telemóve(?:l|is)|palavras?-passe|registos?|contactos?|sec(?:ção|ções)|partilh\\p{L}*|vós|vosso',
      ].join('|')})(?!\\p{L})`,
      'iu',
    ),
    // Something can also be sent by e-mail, so the question names a server.
    privacy: /(?<!\p{L})(enviad[oa]s? para algum servidor|sem internet)(?!\p{L})/iu,
    ads: /(?<!\p{L})(anúncios?|publicidade)(?!\p{L})/iu,
    outcomes:
      /(?<!\p{L})(ficam?|nítid[oa]s?|clar[oa]s?|legíve(?:l|is)|ler|quase|bastante|suficientes?|diferenças?|mant[êé]m|(?<!que )cabem?|imprimir)(?!\p{L})/iu,
    typical: /(?<!\p{L})(normalmente|costumam?)(?!\p{L})/iu,
    quoted: /“([^”]+)”/g,
    clicked: /(?<!\p{L})(?:Clique em|Toque em) (\p{Lu}[^.]*)/gu,
    verdicts:
      /(?<!\p{L})(segur[oa]s?|segurança|inofensiv[oa]s?|antivírus|malware|ameaças?|infectad[oa]s?|(está|estão) limp[oa]s?|arquivo limpo|de propósito|intencional(mente)?|intencionais)(?!\p{L})/iu,
    promises:
      /(?<!\p{L})(precisão|precisos|exat\p{L}*|perfeit\p{L}*|sem erros|todos os idiomas|todas as línguas|qualquer (?:idioma|língua))(?!\p{L})/iu,
    byHand: /manuscrit|à mão/i,
    plain: {
      woven:
        /\?|(?<!\p{L})(?:de uma (?:só )?vez|(?:com|a|em) um (?:só |único )?clique|est[ae] (?:ferramenta|editor|conversor|compressor|visualizador|página)|editor|conversor|compressor|visualizador)(?!\p{L})/iu,
      uploads: /(?<!\p{L})(?:não|nunca|nada) (?:é|são) enviad[oa]s?(?!\p{L})|sem enviar/iu,
      languages: /(?<!\p{L})(?:português|ingl[eê]s|árabes?)(?!\p{L})/iu,
      stiff: new RegExp(
        [
          '(?:outros|cada) sina(?:l|is)(?!\\p{L})|sinais estranhos|letras (?:ilegíveis|que o PDF não)|não dizem que letra',
          'linhas de título|sempre à vista|tomad[oa] por uma?(?!\\p{L})|Word não recebe',
          'o que passar|consegue passar|texto para passar(?!\\p{L})|não dá texto|qualidade que cabe|nomes iguais',
          'quais páginas voltaram|as páginas saem|saem? com ela|coisas? neste arquivo|algo sobre pessoas',
        ].join('|'),
        'iu',
      ),
    },
    limits: LIMITS,
  },
};

/** What stands in quotation marks and is an example, not something on the screen. In any language. */
export const examples: readonly string[] = [
  'ABC-000123',
  'Please wait',
  'Page 3 of 12',
  'Página 3 de 12',
  'Seite 3 von 12',
  'Pagina 3 di 12',
  'Page 3 sur 12',
  'صفحة 3 من 12',
  'صفحة ١ من ٩',
];
