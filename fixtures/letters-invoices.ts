import {
  officePdf,
  paragraph,
  widthOf,
  type OfficePage,
  type OfficeStyle,
  type Run,
} from './office.ts';

/**
 * Ordinary letters and invoices in six languages, short as real ones are, so that their fonts hold few letters.
 * What people change in them is a date, a name, a figure, an address or a word: "changes" has such lines
 * before and after, for counting how often a font lacks a letter (docs/tools/edit-pdf-line.md).
 */
export interface OfficeText {
  readonly name: string;
  readonly make: (style: OfficeStyle) => Uint8Array<ArrayBuffer>;
  readonly changes: readonly (readonly [from: string, to: string])[];
}

interface LetterText {
  readonly sender: readonly string[];
  readonly to: readonly string[];
  readonly date: string;
  readonly subject: string;
  readonly greeting: string;
  readonly body: readonly string[];
  readonly end: string;
  readonly name: string;
  readonly changes: OfficeText['changes'];
}

const LEFT = 71;
const RIGHT = 524;

function letterPage(text: LetterText): OfficePage {
  let y = 770;
  const runs: Run[] = [];
  const down = (lines: readonly string[], more: Partial<Run> = {}) => {
    for (const line of lines) {
      runs.push({ text: line, x: LEFT, y, ...more });
      y -= 14.85;
    }
  };
  down(text.sender, { x: RIGHT, align: 'end' });
  y -= 24;
  down(text.to);
  y -= 24;
  down([text.date], { x: RIGHT, align: 'end' });
  y -= 24;
  down([text.subject], { isBold: true, size: 12 });
  y -= 12;
  down([text.greeting]);
  y -= 10;
  for (const one of text.body) {
    const lines = paragraph(one, { x: LEFT, y, width: RIGHT - LEFT });
    runs.push(...lines);
    y = (lines.at(-1)?.y ?? y) - 26;
  }
  down([text.end]);
  y -= 34;
  down([text.name]);
  return { runs };
}

interface InvoiceText {
  readonly from: readonly string[];
  readonly title: string;
  readonly facts: readonly (readonly [string, string])[];
  readonly to: readonly string[];
  readonly heads: readonly [string, string, string, string];
  readonly rows: readonly (readonly [string, string, string, string])[];
  readonly total: readonly [string, string];
  readonly note: string;
  readonly changes: OfficeText['changes'];
}

/** Ends of the columns with figures. */
const COLUMNS = [360, 440, 515] as const;

function invoicePage(text: InvoiceText): OfficePage {
  const runs: Run[] = [];
  const rules: string[] = [];
  const rule = (y: number) =>
    rules.push(`${String(LEFT)} ${String(y)} ${String(RIGHT - LEFT)} 0.5 re f`);
  for (const [nth, line] of text.from.entries())
    runs.push({ text: line, x: LEFT, y: 770 - nth * 14, ...(nth === 0 ? { isBold: true } : {}) });
  runs.push({ text: text.title, x: RIGHT, y: 770, align: 'end', isBold: true, size: 18 });
  for (const [nth, line] of text.to.entries())
    runs.push({ text: line, x: LEFT, y: 670 - nth * 14 });
  for (const [nth, [label, value]] of text.facts.entries()) {
    runs.push({ text: label, x: 350, y: 670 - nth * 14 });
    runs.push({ text: value, x: RIGHT, y: 670 - nth * 14, align: 'end' });
  }
  let y = 570;
  const row = ([what, ...figures]: readonly string[], isBold = false) => {
    runs.push({ text: what ?? '', x: LEFT + 6, y, isBold });
    for (const [nth, figure] of figures.entries())
      if (figure !== '')
        runs.push({ text: figure, x: COLUMNS[nth] ?? RIGHT, y, align: 'end', isBold });
    rule(y - 7);
    y -= 22;
  };
  rule(y + 15);
  row(text.heads, true);
  for (const one of text.rows) row(one);
  row([text.total[0], '', '', text.total[1]], true);
  runs.push(...paragraph(text.note, { x: LEFT, y: y - 20, width: RIGHT - LEFT }));
  return { runs, drawing: rules.join('\n') };
}

const letters: Readonly<Record<string, LetterText>> = {
  en: {
    sender: ['Green Lane Primary School', '14 Green Lane', 'Bristol BS3 4QT'],
    to: ['Mr and Mrs Harper', '27 Mill Road', 'Bristol BS5 6LD'],
    date: '12 March 2026',
    subject: 'School trip to the science museum',
    greeting: 'Dear Mr and Mrs Harper,',
    body: [
      'Thank you for your letter about the school trip. We are pleased to tell you that there is still a place for Emma. The bus leaves the school at 8.30 on Friday morning and is back by 16.00.',
      'Please send us the signed form by Tuesday. The price is 24 pounds for each child and covers the bus, the tickets and a warm lunch. If you have any questions, call the office on 0117 496 0352.',
    ],
    end: 'Yours sincerely,',
    name: 'Helen Ward',
    changes: [
      ['12 March 2026', '19 March 2026'],
      ['12 March 2026', '3 April 2026'],
      ['27 Mill Road', '81 Station Road'],
      ['Dear Mr and Mrs Harper,', 'Dear Ms Quinn,'],
      ['Helen Ward', 'Daniel Fox'],
      ['Mr and Mrs Harper', 'Mrs Harper'],
      ['School trip to the science museum', 'School trip to the art museum'],
      ['Yours sincerely,', 'Kind regards,'],
    ],
  },
  de: {
    sender: ['Hausverwaltung Berger', 'Lindenstraße 8', '50674 Köln'],
    to: ['Frau Sabine Vogel', 'Am Markt 15', '50667 Köln'],
    date: '4. Februar 2026',
    subject: 'Ablesung der Heizung in Ihrer Wohnung',
    greeting: 'Sehr geehrte Frau Vogel,',
    body: [
      'am Donnerstag, dem 19. Februar, lesen wir zwischen 9 und 12 Uhr die Heizkörper in Ihrer Wohnung ab. Bitte sorgen Sie dafür, dass alle Räume zugänglich sind.',
      'Falls Sie an diesem Tag nicht zu Hause sind, geben Sie den Schlüssel bitte vorher bei Herrn Maier im Erdgeschoss ab. Einen anderen Termin können Sie unter 0221 4710 88 mit uns vereinbaren.',
    ],
    end: 'Mit freundlichen Grüßen',
    name: 'Thomas Berger',
    changes: [
      ['4. Februar 2026', '11. Februar 2026'],
      ['4. Februar 2026', '3. März 2026'],
      ['Am Markt 15', 'Am Markt 27'],
      ['Frau Sabine Vogel', 'Herrn Jonas Weiß'],
      ['Sehr geehrte Frau Vogel,', 'Sehr geehrte Frau Schulz,'],
      ['Thomas Berger', 'Petra Berger'],
      ['Ablesung der Heizung in Ihrer Wohnung', 'Ablesung der Heizung in Ihrem Haus'],
      ['50667 Köln', '50823 Köln'],
    ],
  },
  fr: {
    sender: ['Mairie de Saint-Aubin', '2 place de la République', '76410 Saint-Aubin'],
    to: ['Madame Claire Dupont', '18 rue des Écoles', '76410 Saint-Aubin'],
    date: 'Le 9 janvier 2026',
    subject: 'Votre demande de carte de stationnement',
    greeting: 'Madame,',
    body: [
      'Nous avons bien reçu votre demande de carte de stationnement. Votre dossier est complet et la carte sera prête à partir du 23 janvier.',
      'Vous pouvez la retirer à l’accueil de la mairie, du lundi au vendredi, de 9 h à 17 h. Merci de vous munir d’une pièce d’identité et de la somme de 30 euros.',
    ],
    end: 'Veuillez agréer, Madame, nos salutations distinguées.',
    name: 'Le service des habitants',
    changes: [
      ['Le 9 janvier 2026', 'Le 16 janvier 2026'],
      ['Le 9 janvier 2026', 'Le 4 février 2026'],
      ['18 rue des Écoles', '45 rue des Écoles'],
      ['Madame Claire Dupont', 'Monsieur Hugo Blanc'],
      ['Madame,', 'Monsieur,'],
      ['Le service des habitants', 'Le service technique'],
      ['Votre demande de carte de stationnement', 'Votre demande de carte de bus'],
    ],
  },
  es: {
    sender: ['Gimnasio Las Palmas', 'Calle Mayor 40', '28013 Madrid'],
    to: ['Sra. Lucía Romero', 'Avenida del Sol 7', '28045 Madrid'],
    date: '15 de abril de 2026',
    subject: 'Cambio de horario de las clases',
    greeting: 'Estimada Sra. Romero:',
    body: [
      'Le informamos de que a partir del lunes 4 de mayo la clase de natación empieza a las 18.30 y termina a las 19.45. El precio de la cuota no cambia.',
      'Si el nuevo horario no le conviene, puede elegir otro grupo hasta el día 28 de abril. Llámenos al 915 23 67 80 y le ayudaremos con mucho gusto.',
    ],
    end: 'Un saludo cordial,',
    name: 'Marta Ibáñez',
    changes: [
      ['15 de abril de 2026', '16 de abril de 2026'],
      ['15 de abril de 2026', '2 de junio de 2026'],
      ['Avenida del Sol 7', 'Avenida del Sol 93'],
      ['Sra. Lucía Romero', 'Sr. Pablo Romero'],
      ['Estimada Sra. Romero:', 'Estimado Sr. Vega:'],
      ['Marta Ibáñez', 'Carlos Ibáñez'],
      ['Cambio de horario de las clases', 'Cambio de lugar de las clases'],
    ],
  },
};

const invoices: Readonly<Record<string, InvoiceText>> = {
  en: {
    from: ['Barton Garden Services', '5 Orchard Close, Leeds LS7 3AB', 'VAT number GB 284 1175 36'],
    title: 'Invoice',
    to: ['Oakfield Dental Practice', '92 High Street', 'Leeds LS1 6TR'],
    facts: [
      ['Invoice number', '2026-0147'],
      ['Date', '28 February 2026'],
      ['Due by', '14 March 2026'],
    ],
    heads: ['Work', 'Hours', 'Price', 'Amount'],
    rows: [
      ['Cutting the hedge', '6', '32.00', '192.00'],
      ['Mowing the lawn', '3', '28.50', '85.50'],
      ['Taking away the cuttings', '1', '45.00', '45.00'],
    ],
    total: ['Total', '322.50'],
    note: 'Please pay by bank transfer to account 40718329, sort code 20-45-71. Thank you for your custom.',
    changes: [
      ['2026-0147', '2026-0148'],
      ['28 February 2026', '30 June 2026'],
      ['192.00', '224.00'],
      ['322.50', '354.50'],
      ['322.50', '1,322.50'],
      ['Mowing the lawn', 'Mowing both lawns'],
      ['92 High Street', '16 Park Avenue'],
      ['Oakfield Dental Practice', 'Oakfield Dentists'],
    ],
  },
  de: {
    from: ['Malerbetrieb Krüger', 'Hafenweg 3, 24103 Kiel', 'USt-IdNr. DE 813 604 927'],
    title: 'Rechnung',
    to: ['Café am Hafen', 'Seestraße 21', '24105 Kiel'],
    facts: [
      ['Rechnungsnummer', '2026-058'],
      ['Datum', '17.03.2026'],
      ['Zahlbar bis', '31.03.2026'],
    ],
    heads: ['Leistung', 'Menge', 'Preis', 'Betrag'],
    rows: [
      ['Wände streichen', '48', '9,50', '456,00'],
      ['Decke streichen', '26', '11,00', '286,00'],
      ['Material', '1', '134,70', '134,70'],
    ],
    total: ['Summe', '876,70 €'],
    note: 'Bitte überweisen Sie den Betrag auf das Konto DE44 2105 0170 0012 3456 78. Vielen Dank für Ihren Auftrag.',
    changes: [
      ['2026-058', '2026-059'],
      ['17.03.2026', '24.03.2026'],
      ['456,00', '475,00'],
      ['876,70 €', '895,70 €'],
      ['Decke streichen', 'Fenster streichen'],
      ['Material', 'Farbe und Material'],
      ['Seestraße 21', 'Bergstraße 9'],
      ['Café am Hafen', 'Hotel am Hafen'],
    ],
  },
  it: {
    from: ['Officina Rossi', 'Via Roma 12, 40121 Bologna', 'Partita IVA 02947510376'],
    title: 'Fattura',
    to: ['Studio Bianchi', 'Piazza Verdi 6', '40126 Bologna'],
    facts: [
      ['Numero', '86/2026'],
      ['Data', '5 maggio 2026'],
      ['Scadenza', '4 giugno 2026'],
    ],
    heads: ['Lavoro', 'Quantità', 'Prezzo', 'Importo'],
    rows: [
      ['Cambio olio e filtro', '1', '89,00', '89,00'],
      ['Pastiglie dei freni', '2', '47,50', '95,00'],
      ['Manodopera', '3', '38,00', '114,00'],
    ],
    total: ['Totale', '298,00'],
    note: 'Il pagamento può avvenire con bonifico entro la data di scadenza. Grazie per la fiducia.',
    changes: [
      ['86/2026', '87/2026'],
      ['5 maggio 2026', '12 maggio 2026'],
      ['5 maggio 2026', '30 luglio 2026'],
      ['114,00', '152,00'],
      ['298,00', '336,00'],
      ['Piazza Verdi 6', 'Via Garibaldi 31'],
      ['Studio Bianchi', 'Studio Ferrari'],
    ],
  },
  pt: {
    from: ['Padaria Central', 'Rua das Flores 55, 4050 Porto', 'NIF 508 214 963'],
    title: 'Fatura',
    to: ['Escola Básica do Bairro', 'Rua Nova 130', '4100 Porto'],
    facts: [
      ['Número', '312/2026'],
      ['Data', '20 de outubro de 2026'],
      ['Pagar até', '19 de novembro de 2026'],
    ],
    heads: ['Produto', 'Quantidade', 'Preço', 'Valor'],
    rows: [
      ['Pão de centeio', '40', '1,80', '72,00'],
      ['Bolo de maçã', '4', '16,50', '66,00'],
      ['Entrega', '1', '7,00', '7,00'],
    ],
    total: ['Total', '145,00'],
    note: 'O pagamento é feito por transferência bancária. Obrigado pela preferência.',
    changes: [
      ['312/2026', '313/2026'],
      ['20 de outubro de 2026', '21 de outubro de 2026'],
      ['20 de outubro de 2026', '8 de janeiro de 2027'],
      ['72,00', '90,00'],
      ['145,00', '163,00'],
      ['Bolo de maçã', 'Bolo de chocolate'],
      ['Rua Nova 130', 'Rua do Sol 24'],
    ],
  },
};

export const letterEn = letters.en as LetterText;

export const officeTexts: readonly OfficeText[] = [
  ...Object.entries(letters).map(([locale, text]) => ({
    name: `letter-${locale}`,
    make: (style: OfficeStyle) => officePdf([letterPage(text)], style),
    changes: text.changes,
  })),
  ...Object.entries(invoices).map(([locale, text]) => ({
    name: `invoice-${locale}`,
    make: (style: OfficeStyle) => officePdf([invoicePage(text)], style),
    changes: text.changes,
  })),
];

/** What each page of "linesPdf" is for, counted from 0. */
export const linePages = {
  letter: 0,
  invoice: 1,
  even: 2,
  linked: 3,
  turned: 4,
  cropped: 5,
  fields: 6,
} as const;

/** The house style of the first two pages, then one page for each thing that a change must leave in order. */
export function linesPdf(style: OfficeStyle = 'writer'): Uint8Array<ArrayBuffer> {
  const letter = letters.en;
  const invoice = invoices.en;
  if (letter === undefined || invoice === undefined) throw new Error('The texts are not there');
  const link = 'on our website';
  const before = 'The opening times are ';
  const [from, to] = [LEFT + widthOf(before), LEFT + widthOf(before + link)];
  const rect = `${from.toFixed(2)} 697 ${to.toFixed(2)} 711`;
  const field =
    '/Type /Annot /Subtype /Widget /FT /Tx /T (name) /F 4 /Rect [200 690 400 712] /DA (/Helv 11 Tf 0 g)';
  return officePdf(
    [
      letterPage(letter),
      invoicePage(invoice),
      {
        runs: [
          {
            text: 'A block with even edges',
            x: 297.5,
            y: 760,
            size: 16,
            isBold: true,
            align: 'middle',
          },
          ...paragraph(letter.body.join(' '), {
            x: LEFT,
            y: 720,
            width: RIGHT - LEFT,
            align: 'both',
          }),
        ],
      },
      {
        runs: [
          { text: `${before}${link} and at the door.`, x: LEFT, y: 700 },
          { text: 'The hall measures 120 m', x: LEFT, y: 660 },
          { text: '2', x: LEFT + widthOf('The hall measures 120 m'), y: 664, size: 7 },
        ],
        drawing: `${from.toFixed(2)} 698 ${(to - from).toFixed(2)} 0.6 re f`,
        entries:
          `/Annots [<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${rect}] ` +
          '/A << /S /URI /URI (https://example.com/) >> >>]',
      },
      { runs: turned('The page is turned in the file', 520), entries: '/Rotate 90' },
      {
        runs: [{ text: 'Only a part of the page is seen', x: 120, y: 600 }],
        entries: '/CropBox [100 500 450 700]',
      },
      {
        runs: [{ text: 'Name of the child', x: LEFT, y: 696 }],
        entries: (pdf) => {
          const own = pdf.add(`<< ${field} >>`);
          pdf.catalogue.push(
            `/AcroForm << /Fields [${own}] /DA (/Helv 11 Tf 0 g) /DR << /Font << /Helv ${pdf.font} >> >> >>`,
          );
          return `/Annots [${own}]`;
        },
      },
    ],
    style,
  );
}

const turned = (text: string, y: number): Run[] => [{ text, x: LEFT, y }];
