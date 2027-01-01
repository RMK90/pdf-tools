/** The names of the months and their short forms, from January on, without accents and points. */
const names = {
  en: `january jan, february feb, march mar, april apr, may, june jun, july jul, august aug,
    september sep sept, october oct, november nov, december dec`,
  de: `januar janner, februar, marz mrz, april, mai, juni, juli, august, september, oktober okt, november,
    dezember dez`,
  fr: `janvier janv, fevrier fevr fev, mars, avril avr, mai, juin, juillet juil, aout, septembre, octobre,
    novembre, decembre`,
  es: `enero ene, febrero, marzo, abril abr, mayo, junio, julio, agosto ago, septiembre setiembre, octubre,
    noviembre, diciembre dic`,
  it: `gennaio gen, febbraio, marzo, aprile, maggio mag, giugno giu, luglio lug, agosto, settembre set sett,
    ottobre ott, novembre, dicembre`,
  pt: `janeiro, fevereiro, marco, abril, maio, junho, julho, agosto, setembro, outubro out, novembro,
    dezembro`,
} as const;

/** The language in which Excel writes the name, by the number that its formats have for it. */
const codes = { en: '409', de: '407', fr: '40C', es: '40A', it: '410', pt: '416' } as const;

export interface Month {
  /** From 1 to 12. */
  readonly number: number;
  readonly isShort: boolean;
  /** As in "409". */
  readonly language: string;
}

/** A short form that several languages have is that of the first. They all mean the same month. */
const months = new Map<string, Month>();
for (const [language, all] of Object.entries(names))
  for (const [at, forms] of all.split(',').entries())
    for (const [nth, form] of forms.trim().split(/\s+/).entries())
      if (!months.has(form))
        months.set(form, {
          number: at + 1,
          // "May" is as long as its short form, and "janner" and "setiembre" are long ones.
          isShort: nth > 0 && form.length < 5,
          language: codes[language as keyof typeof codes],
        });

export const monthOf = (name: string): Month | undefined =>
  months.get(name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
