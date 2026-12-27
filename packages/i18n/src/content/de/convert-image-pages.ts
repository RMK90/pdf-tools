import { formatOf, photoText } from '../measured/index.ts';
import type { PageContent } from '../types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [jpg, png, webp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('de', format).file,
) as [string, string, string];

const note = `Gemessen an einem Testfoto mit ${photoText('de').megapixels} Megapixeln, in jedem Format gespeichert.`;
const download = 'Klicken Sie auf „Bilder umwandeln“. Laden Sie sie einzeln oder als ZIP herunter.';

const uploaded = {
  question: 'Werden meine Bilder hochgeladen?',
  answer: 'Nein. Sie werden auf Ihrem Gerät umgewandelt.',
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
  return {
    title: `${from} in ${to} umwandeln kostenlos online - ohne Anmeldung`,
    description,
    h1: `${from} in ${to} umwandeln`,
    intro,
    howTo,
    details: {
      heading: `${from} und ${to} im Vergleich`,
      note,
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded],
    goodToKnow,
  };
}

export const convertImagePages: Readonly<Record<Pair, PageContent>> = {
  'png-to-jpg': pageOf('PNG', 'JPG', {
    description:
      'Speichern Sie PNG-Bilder als JPG: Fotos werden dabei viel kleiner und öffnen sich überall. Mehrere auf einmal, kostenlos, ohne Hochladen.',
    intro:
      'Ein Foto als PNG ist um ein Vielfaches größer als nötig. Speichern Sie es als JPG, ein einzelnes Bild oder einen ganzen Ordner.',
    howTo: ['Fügen Sie Ihre PNG-Bilder hinzu.', download],
    items: [
      ['Dateigröße', `Unser Foto hatte ${png} als PNG und ${jpg} als JPG.`],
      [
        'Durchsichtige Stellen',
        'Sie werden weiß. Ein Logo ohne Hintergrund bekommt also ein weißes Feld.',
      ],
      [
        'Scharfe Kanten',
        'Um Buchstaben und dünne Linien können schwache Schlieren entstehen. Lassen Sie Screenshots als PNG.',
      ],
    ],
    next: { text: 'Lieber umgekehrt? {page}', variant: 'jpg-to-png' },
    faq: [
      [
        'Warum wurde mein Screenshot kaum kleiner?',
        'PNG ist bei großen einfarbigen Flächen schon klein. JPG spart bei Fotos, wo jeder Pixel etwas anders ist.',
      ],
      [
        'Kann ich mein Logo auf eine andere Farbe als Weiß setzen?',
        'Hier nicht. Legen Sie das Logo vorher in einem Zeichenprogramm auf den gewünschten Hintergrund und wandeln Sie es dann um.',
      ],
    ],
    goodToKnow: [
      'JPG wird in hoher Qualität gespeichert. Bei einem Foto sehen Sie in normaler Größe keinen Unterschied.',
      'Fast jedes Formular und jede Druckerei nimmt JPG an, PNG nicht immer.',
      'Behalten Sie das PNG, wenn Sie das Bild noch bearbeiten möchten.',
    ],
  }),
  'jpg-to-png': pageOf('JPG', 'PNG', {
    description:
      'Speichern Sie JPG-Fotos als PNG, für Programme und Formulare, die nichts anderes annehmen. Auch viele auf einmal, kostenlos und ohne Hochladen.',
    intro:
      'Manche Programme, Drucker und Spiele verlangen PNG. Hier wandeln Sie Ihr JPG um, ohne dass noch etwas verloren geht. Der Hintergrund wird nicht entfernt.',
    howTo: ['Fügen Sie Ihre JPG-Fotos hinzu.', download],
    items: [
      ['Dateigröße', `Sie wächst: Aus ${jpg} als JPG wurden ${png} als PNG.`],
      [
        'Qualität',
        'Unverändert. PNG behält jeden Pixel des JPG, auch die Schlieren, die es schon hatte.',
      ],
      [
        'Hintergrund',
        'Unverändert. PNG kann durchsichtige Stellen haben, beim Umwandeln entstehen aber keine.',
      ],
    ],
    next: {
      text: 'Ist die Datei jetzt zu groß? Zurück geht es hier: {page}',
      variant: 'png-to-jpg',
    },
    faq: [
      [
        'Sieht ein JPG als PNG besser aus?',
        'Nein. Was das JPG verloren hat, kommt nicht zurück. Bearbeiten und speichern Sie das PNG aber neu, geht nichts mehr verloren.',
      ],
      [
        'Bekomme ich einen durchsichtigen Hintergrund?',
        'Nein, Weiß bleibt weiß. Dafür brauchen Sie ein Programm, das das Motiv freistellt.',
      ],
    ],
    goodToKnow: [
      'Ort und Kameradaten im Foto werden entfernt.',
      'Quer aufgenommene Fotos kommen richtig herum heraus.',
      'Bemängelt ein Formular nur die Dateigröße, komprimieren Sie lieber das JPG. PNG hilft da nicht.',
    ],
  }),
  'webp-to-jpg': pageOf('WebP', 'JPG', {
    description:
      'Ein WebP von einer Website, das Ihr Programm nicht öffnet? Machen Sie hier ein JPG daraus, eines oder viele. Kostenlos, und die Dateien bleiben bei Ihnen.',
    intro:
      'Websites mögen WebP, weil es klein ist, aber ältere Programme, Drucker und Formulare weisen es oft ab. Als JPG öffnet sich dasselbe Bild fast überall.',
    howTo: ['Fügen Sie Ihre WebP-Dateien hinzu.', download],
    items: [
      ['Dateigröße', `Unser Testfoto wuchs von ${webp} als WebP auf ${jpg} als JPG.`],
      [
        'Qualität',
        'Es wird in hoher Qualität neu gespeichert. Bei einem Foto sollten Sie keinen Unterschied sehen.',
      ],
      [
        'Bewegung',
        'Ein JPG bewegt sich nicht. Von einem animierten WebP bekommen Sie das erste Bild.',
      ],
    ],
    next: {
      text: 'Für ein Logo oder eine Zeichnung mit durchsichtigen Stellen: {page}',
      variant: 'webp-to-png',
    },
    faq: [
      [
        'Warum enden Bilder von Websites auf .webp?',
        'Die Website schickt dieses Format, damit ihre Seiten schneller laden, und Ihr Browser speichert, was er bekommt. Mit dem Bild ist alles in Ordnung.',
      ],
      [
        'Kann ich die Datei nicht in .jpg umbenennen?',
        'Nein. Der Name ändert sich, der Inhalt aber nicht, und manche Programme weisen sie weiter ab.',
      ],
    ],
    goodToKnow: [
      'Durchsichtige Stellen werden weiß.',
      'Ort und Kameradaten werden entfernt, falls es welche gibt.',
      'Für ein Dokument müssen Sie nicht erst umwandeln: WebP kann direkt in eine PDF.',
    ],
  }),
  'webp-to-png': pageOf('WebP', 'PNG', {
    description:
      'WebP als PNG speichern und durchsichtige Stellen behalten, für Logos, Sticker und Zeichnungen. Beliebig viele Dateien, kostenlos, ohne Hochladen.',
    intro:
      'PNG ist die sichere Wahl für ein Logo, einen Sticker oder eine Zeichnung: Durchsichtiges bleibt durchsichtig, Kanten bleiben sauber. Der Hintergrund eines Fotos wird nicht entfernt.',
    howTo: ['Fügen Sie Ihre WebP-Bilder hinzu.', download],
    items: [
      [
        'Durchsichtige Stellen',
        'Sie bleiben durchsichtig. Ein deckender Hintergrund bleibt ebenfalls.',
      ],
      ['Qualität', 'Jeder Pixel, den Sie im WebP sehen, ist auch im PNG.'],
      [
        'Dateigröße',
        `Klein bei flächigen Farben, groß bei Fotos: Unser Testfoto ging von ${webp} auf ${png}.`,
      ],
    ],
    next: {
      text: 'Für Fotos ergibt dieses Paar viel kleinere Dateien: {page}',
      variant: 'webp-to-jpg',
    },
    faq: [
      [
        'Mein Sticker ist animiert. Was passiert damit?',
        'Das PNG zeigt sein erstes Bild und bewegt sich nicht.',
      ],
      [
        'Kann ich das PNG danach bearbeiten?',
        'Ja, in fast jedem Zeichenprogramm, und erneutes Speichern kostet keine Qualität.',
      ],
    ],
    goodToKnow: [
      'Hatte das WebP schon Schlieren vom Komprimieren, sind sie auch im PNG.',
      'Ältere Büroprogramme öffnen PNG, aber kein WebP.',
      'Für eine Website behalten Sie das WebP. Es lädt schneller.',
      'Ort und Kameradaten werden entfernt, falls es welche gibt.',
    ],
  }),
  'jfif-to-jpg': pageOf('JFIF', 'JPG', {
    description:
      'JFIF wird hier ganz ohne Verlust zu JPG: Es ist dieselbe Art Bild mit einer anderen Endung. Auch viele auf einmal, kostenlos und ohne Hochladen.',
    intro:
      'Windows speichert Bilder aus dem Internet manchmal mit der Endung .jfif, und Formulare weisen sie ab. Innen sind es normale JPG-Dateien. Geben Sie ihnen die Endung, die jeder kennt.',
    howTo: [
      'Fügen Sie die JFIF-Dateien hinzu.',
      'Klicken Sie auf „Bilder umwandeln“. Einzustellen gibt es nichts.',
    ],
    items: [
      ['Was sich ändert', 'Nur die Endung des Namens.'],
      ['Was es kostet', 'Nichts. Kein Pixel ändert sich, und die Datei bleibt genau gleich groß.'],
      [
        'Was darin bleibt',
        'Alles, auch Ort und Datum, falls die Datei sie hat. Wer sie loswerden will, ändert die Bildgröße.',
      ],
    ],
    next: { text: 'Für andere Formate nehmen Sie die Hauptseite: {page}' },
    faq: [
      [
        'Was ist eine JFIF-Datei?',
        'JFIF ist die übliche Art, ein JPG zu speichern, und fast jedes JPG hält sich daran. Die Endung taucht nur wegen einer Einstellung in Windows auf.',
      ],
      [
        'Kann ich sie auch selbst umbenennen?',
        'Ja, das Ergebnis ist dasselbe. Hier sparen Sie Zeit bei vielen Dateien, oder wenn sich die Endung am Smartphone oder Dienstrechner nicht ändern lässt.',
      ],
    ],
    goodToKnow: [
      'JPG, JPEG, JFIF und JPE sind vier Endungen für dasselbe Format.',
      'Das Bild wird nicht neu gespeichert. Sie können das also beliebig oft tun.',
      'Damit .jfif gar nicht erst entsteht, tippen Sie beim Speichern .jpg ans Ende des Namens.',
    ],
  }),
};
