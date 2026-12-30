import { readFileSync } from 'node:fs';
import { bytesSource, createMupdfEngine, fontFiles, type Engine } from '@pdf-tools/pdf-core/node';

/**
 * Pages that hold only a picture of text, as a scanner makes them. All of the text is made up. What stands
 * on them is known word for word, so they show what text recognition gets right and wrong.
 */
export interface Scan {
  readonly name: string;
  /** Of the text, the first is that of the page. */
  readonly languages: readonly string[];
  readonly text: readonly string[];
  /** How far the sheet lay crooked, clockwise in degrees. */
  readonly slant?: number;
  /** The picture lies on its side, and the page says that it is to be turned. */
  readonly isTurned?: boolean;
}

const arabicText = [
  'تقرير عن أعمال المكتبة العامة',
  'فتحت المكتبة أبوابها للزوار في بداية العام بعد أن انتهت أعمال الصيانة التي استمرت أربعة أشهر.',
  'ويستطيع القارئ أن يبحث عن أي كتاب من خلال البرنامج الجديد، ثم يطلبه من موظف القاعة.',
  'نظمت المكتبة سبع ندوات، وكانت أكثرها إقبالا ندوة عن تاريخ الخط العربي.',
];

export const scans: readonly Scan[] = [
  { name: 'arabic', languages: ['ar'], text: arabicText },
  {
    name: 'mixed',
    languages: ['ar', 'en'],
    text: [
      'افتتحت مكتبة Koha يوم 15/01/2014 وزارها 3,482 شخصا في عام 2014 وحده',
      'تضم المكتبة الآن أكثر من 48,000 كتاب، منها 6,150 كتابا للأطفال.',
      'يعمل البرنامج على كل جهاز فيه متصفح مثل Firefox أو Chrome.',
      'The library is open to everyone, and reading is free.',
      'للأسئلة يمكن الاتصال بالرقم 555-0142 قبل نهاية شهر آذار.',
    ],
  },
  {
    name: 'english',
    languages: ['en'],
    text: [
      'Report on the work of the public library',
      'The library opened its doors to visitors on 15 January 2025, after four months of repairs.',
      'It holds more than 48,000 books, of which 6,150 are for children. A year costs $12.50.',
      'Questions? Call 555-0142 or write to library@example.org.',
    ],
  },
  { name: 'arabic-slanted', languages: ['ar'], text: arabicText, slant: 2.5 },
  {
    name: 'arabic-digits',
    languages: ['ar'],
    text: [
      'افتتحت المكتبة يوم ١٥/٠١/٢٠١٤ وزارها ٣٤٨٢ شخصا في عام ٢٠١٤ وحده',
      'المادة ٢٧ من القانون رقم ٦٩ لسنة ١٩٥٨',
      'بلغ عدد الكتب ٤٨٠٠٠ كتاب، منها ٦١٥٠ كتابا للأطفال.',
      'تفتح القاعة من الساعة ٩ حتى الساعة ٢١ في كل أيام الأسبوع.',
    ],
  },
  {
    // Read with Arabic alone, whose data has no Latin letter.
    name: 'arabic-latin',
    languages: ['ar'],
    text: [
      'أرسل قسم Finance كتابا إلى Islamic Bank في بداية العام.',
      'كان موضوع التقرير COVID-19 كما ورد في الوثيقة A76/4 نفسها.',
      'يمكن الكتابة إلى العنوان library@example.org أو زيارة المكتبة.',
      'يعمل الموظفون على Microsoft Word وعلى نظام Koha منذ عام 2014 وحده.',
      'هل قرأت الكتاب، والتقرير؛ والرسالة؟ بلغ العدد 3,482 كتابا، وزاد في عام 2015، ثم نقص.',
    ],
  },
  { name: 'arabic-turned', languages: ['ar'], text: arabicText, isTurned: true },
];

/** The scan as a PDF file of one page. The fonts are those that our tools write with. */
export function scanPdf(scan: Scan): Blob {
  const engine = createMupdfEngine();
  const font = (file: string) => bytesSource(readFileSync(file));
  engine.useFonts({ arabic: font(fontFiles.arabic), latin: font(fontFiles.latin) });
  try {
    const isRtl = scan.languages[0] === 'ar';
    const contents = scan.text.map((text) => ({
      type: 'text' as const,
      text,
      color: [0, 0, 0] as const,
      size: 14,
      direction: 'auto' as const,
      align: 'start' as const,
      maxWidth: 450,
    }));
    let y = 70;
    const places = contents.map((one, content) => {
      const at = [isRtl ? 525 : 70, y] as const;
      y += engine.measureText(one.text, one)[1] + 12;
      return { content, page: 0, at, anchor: [isRtl ? 1 : 0, 0] as const };
    });
    const written = engine.stamp(blankPage(engine), contents, places);
    const drawn = rotated(engine.renderPage(written, 0, 200 / 72), scan);
    const document = engine.newDocument();
    engine.addPicture(
      document,
      { ...drawn, isPhoto: false },
      { page: 'a4', orientation: 'auto', margin: 'none' },
    );
    const shown =
      scan.isTurned === true ? engine.assemble([{ document, page: 0, rotation: 90 }]) : document;
    return engine.save(shown, { pack: true });
  } finally {
    engine.closeAll();
  }
}

/** Several scans as one file, and pages of other files between them. */
export async function filePdf(parts: readonly (Scan | Blob)[]): Promise<Blob> {
  const engine = createMupdfEngine();
  try {
    const bytes = parts.map(async (part) =>
      (part instanceof Blob ? part : scanPdf(part)).arrayBuffer(),
    );
    const ids = (await Promise.all(bytes)).map((one) =>
      engine.open(bytesSource(new Uint8Array(one))),
    );
    return engine.save(engine.merge(ids), { pack: true });
  } finally {
    engine.closeAll();
  }
}

/** The page of a scan as a picture by itself, as a phone or a scanner also saves it. */
export async function scanPicture(scan: Scan): Promise<Blob> {
  const engine = createMupdfEngine();
  try {
    const id = engine.open(bytesSource(new Uint8Array(await scanPdf(scan).arrayBuffer())));
    return engine.renderPicture(id, 0, { format: 'jpg', dpi: 200 });
  } finally {
    engine.closeAll();
  }
}

/** White paper of A4: a picture of one colour. */
function blankPage(engine: Engine): number {
  const document = engine.newDocument();
  const pixels = new Uint8ClampedArray(4 * 595 * 842).fill(255);
  engine.addPicture(
    document,
    { width: 595, height: 842, pixels, isPhoto: false },
    { page: 'a4', orientation: 'portrait', margin: 'none' },
  );
  return document;
}

interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** The same picture on a sheet that lay crooked, or on its side. Both turn around the middle. */
function rotated(from: Pixels, { slant = 0, isTurned = false }: Scan): Pixels {
  if (slant === 0 && !isTurned) return from;
  // On its side the top is at the left, which a rotation of the page by 90 degrees makes right.
  const [width, height] = isTurned ? [from.height, from.width] : [from.width, from.height];
  const angle = ((isTurned ? -90 : slant) * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const pixels = new Uint8ClampedArray(4 * width * height).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [across, down] = [x + 0.5 - width / 2, y + 0.5 - height / 2];
      const u = from.width / 2 + across * cos + down * sin - 0.5;
      const v = from.height / 2 - across * sin + down * cos - 0.5;
      for (let colour = 0; colour < 3; colour++)
        pixels[4 * (y * width + x) + colour] = between(from, u, v, colour);
    }
  }
  return { width, height, pixels };
}

/** The colour at a place between dots, from the four around it. Outside is paper. */
function between({ width, height, pixels }: Pixels, u: number, v: number, colour: number): number {
  const [left, top] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [u - left, v - top];
  const dot = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height
      ? 255
      : (pixels[4 * (y * width + x) + colour] ?? 255);
  return (
    (1 - b) * ((1 - a) * dot(left, top) + a * dot(left + 1, top)) +
    b * ((1 - a) * dot(left, top + 1) + a * dot(left + 1, top + 1))
  );
}
