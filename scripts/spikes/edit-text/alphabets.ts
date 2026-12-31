import { letterOfSignName } from '../../../packages/pdf-core/src/lines/sign-names.ts';

/**
 * What a font has to hold so that any word can be written with it: every letter of the language, large and
 * small, and in Arabic every shape that a letter has in a word. For docs/studies/edit-text.md.
 *
 * An Arabic shape is written as its letter and a sign: "a" alone, "i" at the start, "m" in the middle, "f" at
 * the end.
 */
export type Language = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'ar';

const PLAIN = 'abcdefghijklmnopqrstuvwxyz';
/** Small letters that the language has beside the plain ones. */
const MORE: Readonly<Record<Exclude<Language, 'ar'>, string>> = {
  en: '',
  es: 'áéíóúüñ',
  pt: 'áâãàçéêíóôõú',
  fr: 'àâçéèêëîïôùûü',
  de: 'äöü',
  it: 'àèéìòù',
};
/** They have no large form that people use, or it is written with two letters. */
const SMALL_ONLY: Partial<Record<Language, string>> = { de: 'ß' };

/** Letters that join to both sides, and those that join only to the one before. */
const BOTH = 'بتثجحخسشصضطظعغفقكلمنهيئ';
const BEFORE = 'اأإآدذرزوؤةى';
const arabicShapes = [
  ...Array.from(BOTH, (letter) => ['a', 'i', 'm', 'f'].map((form) => letter + form)),
  ...Array.from(BEFORE, (letter) => ['a', 'f'].map((form) => letter + form)),
  ['ءa'],
  ...['لا', 'لأ', 'لإ', 'لآ'].map((pair) => ['a', 'f'].map((form) => pair + form)),
].flat();

const alphabets = new Map<Language, readonly string[]>([
  ['ar', arabicShapes],
  ...Object.entries(MORE).map(([language, more]): [Language, readonly string[]] => {
    const small = PLAIN + more;
    const only = SMALL_ONLY[language as Language] ?? '';
    return [language as Language, Array.from(small + small.toUpperCase() + only)];
  }),
]);
export const alphabetOf = (language: Language): readonly string[] => alphabets.get(language) ?? [];

/** "letters" are those that can be drawn, whether the file uses them or not. */
export const holdsAlphabet = (letters: ReadonlySet<string>, language: Language): boolean =>
  alphabetOf(language).every((letter) => letters.has(letter));

const isMark = (letter: string) => /\p{M}/u.test(letter);
export const isArabicWord = (word: string): boolean => /\p{Script=Arabic}/u.test(word);

/** The shapes of a word, in the order it is read. What does not join stands as it is. */
export function formsOf(word: string): string[] {
  const letters: string[] = [];
  for (const letter of word) {
    const before = letters.at(-1);
    if (before === 'ل' && 'اأإآ'.includes(letter)) letters[letters.length - 1] = before + letter;
    else letters.push(letter);
  }
  const joinsOn = (letter: string | undefined) =>
    letter !== undefined && letter.length === 1 && (BOTH.includes(letter) || letter === 'ـ');
  const joinsBack = (letter: string | undefined) =>
    letter !== undefined &&
    (letter.length === 2 || BOTH.includes(letter) || BEFORE.includes(letter) || letter === 'ـ');
  const next = (at: number, step: 1 | -1) => {
    let other = at + step;
    while (letters[other] !== undefined && isMark(letters[other] ?? '')) other += step;
    return letters[other];
  };
  return letters.map((letter, at) => {
    if (!joinsBack(letter) && letter !== 'ء') return letter;
    const [before, after] = [
      joinsBack(letter) && joinsOn(next(at, -1)),
      joinsOn(letter) && joinsBack(next(at, 1)),
    ];
    return letter + (before ? (after ? 'm' : 'f') : after ? 'i' : 'a');
  });
}

/** The shapes of the block FE80 to FEFC stand in one order: alone, at the end, at the start, in the middle. */
const listed = new Map<number, string>();
{
  let [last, nth] = ['', 0];
  for (let code = 0xfe80; code <= 0xfefc; code++) {
    const letter = String.fromCharCode(code).normalize('NFKC');
    nth = letter === last ? nth + 1 : 0;
    last = letter;
    listed.set(code, letter + ('afim'[nth] ?? ''));
  }
}

/** The shape that a sign of Unicode is, if it is one of an Arabic letter. A plain letter stands alone. */
export function shapeOfListed(code: number): string[] {
  const shape = listed.get(code);
  if (shape !== undefined) return [shape];
  const letter = code >= 0x20 && code < 0xd800 ? String.fromCharCode(code) : '';
  return BOTH.includes(letter) || BEFORE.includes(letter) || letter === 'ء'
    ? letter === ''
      ? []
      : [`${letter}a`]
    : [];
}

const ENDINGS: readonly (readonly [RegExp, string])[] = [
  [/\.(?:init|ini)\b|initial/i, 'i'],
  [/\.(?:medi|med)\b|medial/i, 'm'],
  [/\.(?:fina|fin)\b|final/i, 'f'],
  [/\.(?:isol)\b|isolated/i, 'a'],
];

/** The shape that the name of a sign says. */
export function shapeOfName(name: string): string[] {
  const code = /^uni(FE[0-9A-F]{2})$/.exec(name)?.[1];
  if (code !== undefined) return shapeOfListed(Number.parseInt(code, 16));
  const letter = letterOfSignName(name);
  if (letter === undefined || !isArabicWord(letter)) return [];
  const own = Array.from(letter);
  const [first = '', second = ''] = own;
  const isPair = own.length === 2 && first === 'ل' && 'اأإآ'.includes(second);
  if (own.length > 1 && !isPair) return [];
  if (!isPair && !BOTH.includes(letter) && !BEFORE.includes(letter) && letter !== 'ء') return [];
  return [letter + (ENDINGS.find(([ending]) => ending.test(name))?.[1] ?? 'a')];
}

/** For the fonts of the trial, which also writes Arabic. */
export const shapeNames = { ofListed: shapeOfListed, ofName: shapeOfName };

/** "held" are letters, and for Arabic shapes of letters. Marks must be there, and stretching signs too. */
export const canWrite = (word: string, held: ReadonlySet<string>): boolean =>
  (isArabicWord(word) ? formsOf(word) : Array.from(word)).every((letter) => held.has(letter));

const words = (text: string): readonly string[] => [...new Set(text.trim().split(/\s+/))];

/**
 * Words that a person might want to write instead, chosen by hand: names of people, places and months, words
 * of bills, letters, contracts and forms. As people write them, with a large first letter where one belongs.
 */
export const COMMON_WORDS: Readonly<Record<Language, readonly string[]>> = {
  en: words(`
    January February March April May June July August September October November December Monday Tuesday
    Wednesday Thursday Friday Saturday Sunday John Mary James Patricia Michael Jennifer William Elizabeth
    David Susan Smith Johnson Williams Brown Jones Miller Davis London Paris York Chicago Texas Boston
    Street Avenue Road total amount price invoice payment discount quantity number date address name phone
    company customer order contract agreement signature report manager director department project meeting
    service office school hospital university student teacher engineer doctor lawyer accountant assistant
    first second third before after during between against without within approved rejected pending
    complete draft final new old large small high low increase decrease average year month week day hour
    minute please thank you sincerely regards dear subject copy page table figure chapter section question
    answer example important urgent required optional available`),
  es: words(`
    enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre lunes martes
    miércoles jueves viernes sábado domingo José María Juan Carmen Antonio Ana Francisco Isabel García
    Rodríguez González Fernández López Martínez Sánchez Pérez Madrid Barcelona Sevilla Valencia México
    Bogotá Calle Avenida Plaza total importe precio factura pago descuento cantidad número fecha dirección
    nombre teléfono empresa cliente pedido contrato acuerdo firma informe gerente director departamento
    proyecto reunión servicio oficina escuela hospital universidad estudiante profesor ingeniero médico
    abogado ayudante primero segundo tercero antes después durante entre contra sin aprobado rechazado
    pendiente completo borrador final nuevo viejo grande pequeño alto bajo aumento año mes semana día hora
    minuto gracias saludos estimado asunto copia página tabla capítulo sección pregunta respuesta ejemplo
    importante urgente obligatorio disponible`),
  pt: words(`
    janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro segunda terça
    quarta quinta sexta sábado domingo José Maria João Ana António Francisco Isabel Silva Santos Ferreira
    Pereira Oliveira Costa Rodrigues Lisboa Porto Brasília Paulo Coimbra Rua Avenida Praça total valor
    preço fatura pagamento desconto quantidade número data endereço nome telefone empresa cliente pedido
    contrato acordo assinatura relatório gerente diretor departamento projeto reunião serviço escritório
    escola hospital universidade estudante professor engenheiro médico advogado assistente primeiro segundo
    terceiro antes depois durante entre contra sem aprovado rejeitado pendente completo rascunho final novo
    velho grande pequeno alto baixo aumento ano mês semana dia hora minuto obrigado cumprimentos caro
    assunto cópia página tabela capítulo seção pergunta resposta exemplo importante urgente obrigatório
    disponível`),
  fr: words(`
    janvier février mars avril mai juin juillet août septembre octobre novembre décembre lundi mardi
    mercredi jeudi vendredi samedi dimanche Jean Marie Pierre Nathalie Michel Isabelle François Martin
    Bernard Dubois Thomas Robert Petit Durand Paris Lyon Marseille Toulouse Québec Genève Rue Avenue Place
    total montant prix facture paiement remise quantité numéro date adresse nom téléphone société client
    commande contrat accord signature rapport gérant directeur département projet réunion service bureau
    école hôpital université étudiant professeur ingénieur médecin avocat assistant premier deuxième
    troisième avant après pendant entre contre sans approuvé refusé attente complet brouillon final nouveau
    ancien grand petit haut bas hausse année mois semaine jour heure minute merci cordialement cher objet
    copie page tableau chapitre section question réponse exemple important urgent obligatoire disponible`),
  de: words(`
    Januar Februar März April Mai Juni Juli August September Oktober November Dezember Montag Dienstag
    Mittwoch Donnerstag Freitag Samstag Sonntag Hans Maria Peter Ursula Michael Monika Thomas Müller
    Schmidt Schneider Fischer Weber Meyer Wagner Berlin Hamburg München Köln Wien Zürich Straße Platz Weg
    Summe Betrag Preis Rechnung Zahlung Rabatt Menge Nummer Datum Adresse Name Telefon Firma Kunde Auftrag
    Vertrag Vereinbarung Unterschrift Bericht Leiter Direktor Abteilung Projekt Sitzung Dienst Büro Schule
    Krankenhaus Universität Student Lehrer Ingenieur Arzt Anwalt Assistent erste zweite dritte vor nach
    während zwischen gegen ohne genehmigt abgelehnt offen vollständig Entwurf endgültig neu alt groß klein
    hoch niedrig Erhöhung Jahr Monat Woche Tag Stunde Minute danke Grüße geehrte Betreff Kopie Seite Tabelle
    Kapitel Abschnitt Frage Antwort Beispiel wichtig dringend erforderlich verfügbar`),
  it: words(`
    gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre lunedì
    martedì mercoledì giovedì venerdì sabato domenica Giuseppe Maria Giovanni Anna Antonio Francesca Rossi
    Russo Ferrari Esposito Bianchi Romano Roma Milano Napoli Torino Firenze Via Piazza Corso totale importo
    prezzo fattura pagamento sconto quantità numero data indirizzo nome telefono società cliente ordine
    contratto accordo firma relazione responsabile direttore reparto progetto riunione servizio ufficio
    scuola ospedale università studente professore ingegnere medico avvocato assistente primo secondo terzo
    prima dopo durante tra contro senza approvato respinto attesa completo bozza finale nuovo vecchio grande
    piccolo alto basso aumento anno mese settimana giorno ora minuto grazie saluti gentile oggetto copia
    pagina tabella capitolo sezione domanda risposta esempio importante urgente obbligatorio disponibile`),
  ar: words(`
    يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر الاثنين الثلاثاء الأربعاء
    الخميس الجمعة السبت الأحد محمد أحمد علي فاطمة عائشة خالد يوسف مريم عبدالله حسن القاهرة الرياض دبي بغداد
    دمشق عمان بيروت تونس شارع ميدان المجموع المبلغ السعر فاتورة دفع خصم الكمية رقم تاريخ عنوان الاسم هاتف
    شركة عميل طلب عقد اتفاق توقيع تقرير مدير قسم مشروع اجتماع خدمة مكتب مدرسة مستشفى جامعة طالب أستاذ
    مهندس طبيب محام مساعد الأول الثاني الثالث قبل بعد أثناء بين ضد بدون موافق مرفوض معلق كامل مسودة نهائي
    جديد قديم كبير صغير مرتفع منخفض زيادة سنة شهر أسبوع يوم ساعة دقيقة شكرا تحية عزيزي الموضوع نسخة صفحة
    جدول فصل سؤال جواب مثال مهم عاجل مطلوب متاح غير`),
};
