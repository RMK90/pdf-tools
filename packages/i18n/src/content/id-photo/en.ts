import type { IdPhotoWords } from './types.ts';

export const en: IdPhotoWords = {
  documents: {
    passport: 'Passport',
    'passport-online': 'Passport, online upload',
    'id-card': 'ID card',
    'id-card-online': 'ID card, online upload',
    visa: 'Visa',
    'visa-online': 'Visa, online upload',
    'driving-licence': 'Driving licence',
    'driving-licence-online': 'Driving licence, online upload',
    'residence-permit': 'Residence permit',
    citizenship: 'Citizenship',
    'health-card': 'Health card',
    'green-card': 'Green card',
    'dv-lottery': 'DV lottery entry',
    'uscis-forms': 'Other USCIS forms',
    'pr-card': 'PR card',
    'pr-card-online': 'PR card, online upload',
    'pan-photo': 'PAN card photo, digital certificate',
    'pan-signature': 'PAN card signature, digital certificate',
    'pan-card': 'PAN card, paper form',
    'police-clearance': 'Police clearance, FRRO',
    'carte-vitale': 'Carte Vitale (health card)',
    'transport-card': 'Bus or rail pass',
    'age-card': 'Proof of age card',
    'usual-photo': 'Forms and cards (3 × 4 photo)',
    'work-card': 'Work record book',
    infantil: '“Infantil” photo',
    credencial: '“Credencial” photo',
    'military-card': 'Military card',
    absher: 'Absher upload',
    'work-permit': 'Work permit',
    'emirates-id': 'Emirates ID',
    dni: 'DNI (ID card)',
    'nie-tie': 'NIE or TIE',
  },
  notices: {
    'ca-passport':
      "Canada's passport office doesn't take photos made at home: a photographer has to take them. Your photo is still good for other cards and forms.",
    'de-documents':
      'German offices take only digital photos from a registered photographer or their own terminal. Your photo is still good for other cards and applications.',
    'fr-documents':
      'French offices take only photos from a professional photographer or an authorised booth. Your photo is still good for other cards and applications.',
    'fr-licence':
      'The online request takes a photo with a code from a photographer or an authorised booth. Your photo is still good for other cards and applications.',
    'fr-vitale':
      'The health insurer asks for a photo from a professional or an authorised booth. Your photo is still good for other cards and applications.',
    'br-passport':
      "Brazil's Federal Police takes the passport photo at the desk. Only children under 5 bring one, 5 × 7 cm on a white background.",
  },
  visas: { 'us-visa': 'US visa', schengen: 'Schengen visa' },
  tool: {
    country: 'Country',
    document: 'Document',
    searched: 'Most searched',
    everyCountry: 'All countries and regions',
    alternates: 'Different offices ask for different sizes, so check your form.',
    otherSize: 'Another size',
    sizes: 'Or a size',
    mm: '{size} mm',
    cm: '{size} cm',
    inch: '{size} in',
    pixels: '{pixels} pixels',
    atDpi: '{pixels} pixels at {dpi} dpi',
    asked: 'The size the office asks for.',
    usual: 'The size usually asked for. Check with the office.',
    hintLines: 'Move the frame until the head sits between the lines.',
    hintPlain: 'Move the frame to the part you want to keep.',
    top: 'Top of the head',
    chin: 'Chin',
    least: 'File size from (KB)',
    most: 'File size up to (KB)',
    form: 'From my form',
    formHint: 'Type the numbers from your own form or notice.',
    unit: 'Unit',
    unitPixels: 'Pixels',
    unitCm: 'Centimetres',
    width: 'Width',
    height: 'Height',
    signature: 'It is a signature',
    within: 'The file is {size}, inside your limits.',
    tooSmall: 'The file is only {size}. At {pixels} pixels it cannot get any larger.',
    tooLarge: 'The file is still {size}. At {pixels} pixels it cannot get any smaller.',
    sheet: 'Print sheet',
    paper: 'Paper',
    paperInch: '4 × 6 in',
    paperPhoto: '10 × 15 cm',
    paperA4: 'A4',
    fileType: 'File',
    sheetCount: 'Photos on the sheet: {count}',
    sheetHint: 'Print at 100%, without “fit to page”.',
    sheetSave: 'Download print sheet',
  },
  tables: {
    byCountry: 'Sizes by country',
    other: 'Other documents',
    others: 'Other countries and regions',
    newTab: 'opens in a new tab',
    marks: 'What the marks mean',
    grades: {
      A: 'No mark: we read the size on a page or in a document of the authority itself.',
      B: '† It comes from an official document that we saw only in search results or that someone else read for us.',
      C: '* This is the size usually asked for, according to a company that sells photos. Check with the office before you print.',
    },
    caption:
      'Photo sizes for passports, ID cards and visas, width by height. Pixels are at 300 dpi.',
    captionOther: 'Photo sizes for other documents, width by height. Pixels are at 300 dpi.',
    source: 'Source, {date}',
    checked:
      'We last checked the list on {date}. Sizes without * link to their source, with the day it was read.',
    jump: 'Jump to a country',
    filter: {
      label: 'Find a country or document',
      placeholder: 'Try “India” or “driving licence”',
      found: 'Results: {count}',
      none: 'Nothing found. Try the name of a country.',
    },
    country: 'Country',
    passport: 'Passport',
    idCard: 'ID card',
    visa: 'Visa',
    document: 'Document',
    size: 'Size',
  },
  page: {
    title: 'Passport photo size by country - mm, cm and pixels',
    description:
      'Passport, visa and ID photo sizes by country in mm, cm, inches and pixels, with the official source where there is one. Free tool to crop to each size.',
    h1: 'Passport, visa and ID photo sizes by country',
    intro:
      'Most countries ask for a passport photo of 35 × 45 mm, which is 413 × 531 pixels at 300 dpi. The United States asks for 2 × 2 inches, or 600 × 600 pixels, and Canada for 50 × 70 mm, or 591 × 827 pixels. Choose a size below, and the photo tool opens with it.',
    howTo: [],
    faq: [
      {
        question: 'What is the passport photo size in cm, inches and pixels?',
        answer:
          '35 × 45 mm is 3.5 × 4.5 cm, about 1.4 × 1.8 inches, or 413 × 531 pixels at 300 dpi. The US size of 2 × 2 inches is 5.1 × 5.1 cm, or 600 × 600 pixels.',
      },
      {
        question: 'Does one photo fit both my passport and a visa?',
        answer:
          'Only if both sizes are the same. A British passport and a Schengen visa both ask for 35 × 45 mm, but a US visa needs 2 × 2 inches. Each office also says how old the photo may be.',
      },
      {
        question: 'What is the photo size for a US visa and a Schengen visa?',
        answer:
          'US visa: 2 × 2 inches on paper, or a square upload of 600 × 600 to 1200 × 1200 pixels. Schengen visa: 35 × 45 mm.',
      },
      {
        question: 'What is the photo size for an Indian passport?',
        answer:
          'Indian missions ask for an upload of 630 × 810 pixels. For prints, a mission names 2 × 2 inches. What people in India call “passport size” is usually 35 × 45 mm.',
      },
      {
        question: 'What is the photo size for an Emirates ID?',
        answer:
          '35 × 45 mm, from a document of the UAE identity authority. For a UAE residence permit, 4 × 6 cm is usual.',
      },
    ],
    goodToKnow: [],
  },
};
