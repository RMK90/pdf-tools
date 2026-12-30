import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from '../measured/index.ts';

const names = {
  size: 'Dateigröße',
  quality: 'Qualität',
  clear: 'Transparente Bereiche',
  when: 'Geeignet für',
} as const;

const own = (
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names.size, text: size },
      { name: names.quality, text: quality },
      { name: names.clear, text: clear },
      { name: names.when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote = `Gemessen an einem Testfoto mit ${photoText('de').megapixels} Megapixeln, in jedem Format gespeichert.`;
const pageNote = 'Gemessen an zwei Testseiten in A4, eine getippt und eine in Farbe gescannt.';
const imagesUploaded = {
  question: 'Werden meine Bilder hochgeladen?',
  answer: 'Nein. Die PDF-Datei wird auf Ihrem Gerät erstellt.',
} as const;
const fileUploaded = {
  question: 'Wird meine Datei hochgeladen?',
  answer: 'Nein. Die Bilder entstehen auf Ihrem Gerät.',
} as const;

const photo = {
  jpg: formatOf('de', 'jpg'),
  png: formatOf('de', 'png'),
  webp: formatOf('de', 'webp'),
};
const page = (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
  pagePicture('de', kind, format, dpi);

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', OwnText>> = {
  jpg: own(
    'Wandeln Sie JPG ohne Qualitätsverlust in PDF um. Mehrere Fotos passen in eine Datei, in Ihrer Reihenfolge. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    'JPG in einer PDF',
    photoNote,
    [
      `Die PDF ist so groß wie ihre Bilder: Ein JPG mit ${photo.jpg.file} ergab eine PDF mit ${photo.jpg.pdf}.`,
      'Nichts geht verloren. Eine PDF kann ein JPG genau so enthalten, wie die Kamera es gespeichert hat.',
      'JPG hat keine. Sie wurden weiß oder schwarz, als das Bild als JPG gespeichert wurde.',
      'Fotos, und Papier, das Sie mit dem Smartphone fotografiert haben.',
    ],
    {
      text: 'Screenshots und Zeichnungen haben in diesem Format sauberere Kanten: {page}',
      variant: 'png',
    },
    [
      {
        question: 'Wie halte ich eine PDF mit vielen JPGs klein?',
        answer:
          'Erstellen Sie sie zuerst in voller Qualität und komprimieren Sie sie dann auf die gewünschte Größe. So werden alle Bilder gemeinsam verkleinert und sehen gleich aus.',
      },
      {
        question: 'Ist JPEG dasselbe wie JPG?',
        answer:
          'Ja. Ältere Systeme erlaubten nur drei Buchstaben am Ende eines Dateinamens, daher gibt es beide Schreibweisen.',
      },
      imagesUploaded,
    ],
    [
      'Fotos stehen richtig herum, egal wie Sie das Smartphone gehalten haben.',
      'Ort, Datum und Kameradaten werden nicht in die PDF übernommen.',
      'JPG, PNG und andere Formate können in dieselbe PDF.',
    ],
  ),
  png: own(
    'PNG in PDF umwandeln, und jeder Pixel und die Transparenz bleiben erhalten. Mehrere Bilder in einer Datei, in Ihrer Reihenfolge. Kostenlos.',
    'PNG in einer PDF',
    photoNote,
    [
      `Groß bei Fotos: Unseres hatte ${photo.png.file} als PNG und ${photo.png.pdf} in der PDF, aber ${photo.jpg.file} als JPG. Screenshots und schlichte Zeichnungen bleiben klein.`,
      'Jeder Pixel bleibt genau erhalten, dünne Linien und Buchstaben sind also sauber.',
      'Sie bleiben transparent. Auf einer leeren Seite sehen Sie dort Weiß.',
      'Screenshots, Diagramme, Logos und Unterschriften mit transparentem Hintergrund.',
    ],
    { text: 'Bei Fotos ergibt dieses Format viel kleinere Dateien: {page}', variant: 'jpg' },
    [
      {
        question: 'Meine PDF aus PNG-Bildern ist riesig. Was tun?',
        answer: `Speichern Sie Fotos als JPG und beginnen Sie neu: Unseres brauchte ${photo.jpg.file} statt ${photo.png.file}. Oder komprimieren Sie die PDF, das nimmt Ihnen die Arbeit ab.`,
      },
      {
        question: 'Bleiben Screenshots in der PDF lesbar?',
        answer:
          'Ja, so scharf wie auf Ihrem Bildschirm. Lassen Sie bei langen die Seitengröße auf „Wie das Bild“, denn für A4 werden sie verkleinert.',
      },
      imagesUploaded,
    ],
    [
      'Transparente Bereiche eines Logos oder einer Unterschrift bleiben auch in der PDF transparent.',
      'Sie können PNG mit JPG, WebP, GIF und BMP in einer PDF mischen.',
    ],
  ),
  webp: own(
    'Machen Sie aus WebP eine PDF, damit sich Bilder von Websites überall öffnen. Mehrere in einer Datei, in Ihrer Reihenfolge. Kostenlos, ohne Hochladen.',
    'WebP in einer PDF',
    photoNote,
    [
      `Die PDF wird größer als das Bild: Aus einem WebP mit ${photo.webp.file} wurde eine PDF mit ${photo.webp.pdf}, denn eine PDF kann WebP selbst nicht enthalten.`,
      'Fotos werden als JPG in hoher Qualität neu gespeichert, einen Unterschied sollten Sie nicht sehen. Ein verlustfreies WebP behält jeden Pixel.',
      'Sie bleiben transparent.',
      'Bilder von einer Website, für jemanden, der eine Datei braucht, die sich überall öffnet.',
    ],
    {
      text: 'Haben Sie dasselbe Bild in diesem Format? Nehmen Sie es, denn es wird unverändert eingefügt: {page}',
      variant: 'jpg',
    },
    [
      {
        question: 'Warum habe ich mein Bild als WebP bekommen?',
        answer:
          'Websites verwenden es, weil Seiten damit schneller laden. Beim Speichern bekommen Sie die Datei der Seite, und viele Büro- und Druckprogramme können sie nicht öffnen.',
      },
      {
        question: 'Kann ich WebP mit anderen Bildern in einer PDF mischen?',
        answer:
          'Ja. Fügen Sie WebP, JPG, PNG, GIF und BMP zusammen hinzu. Jedes Bild bekommt eine eigene Seite.',
      },
      imagesUploaded,
    ],
    [
      'Von einem animierten WebP wird nur das erste Bild verwendet.',
      'Sehr große WebP-Fotos können am Smartphone etwas Auflösung verlieren.',
      'Möchten Sie ein WebP drucken, machen Sie vorher eine PDF daraus. Fast jeder Drucker nimmt sie an.',
    ],
  ),
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', OwnText>> = {
  jpg: own(
    'PDF in JPG umwandeln, in hoher Qualität: ein Bild von jeder Seite oder nur von den gewählten. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    'JPG-Bilder Ihrer Seiten',
    pageNote,
    [
      `Eine gescannte Seite hatte bei 150 dpi ${page('scan', 'jpg', 150).size}, als PNG dagegen ${page('scan', 'png', 150).size}. Eine getippte hatte ${page('typed', 'jpg', 150).size}, als PNG ${page('typed', 'png', 150).size}.`,
      'Hoch, aber nicht exakt. Stark vergrößert sehen Sie leichte Bildfehler um die Buchstaben.',
      'Keine. Seiten bekommen einen weißen Hintergrund.',
      'Seiten mit Fotos, Scans, und Chats oder Websites, die keine PDF annehmen.',
    ],
    {
      text: 'Bei Seiten mit Text und Zeichnungen vergleichen Sie das andere Format: {page}',
      variant: 'png',
    },
    [
      {
        question: 'Wie groß ist eine Seite als JPG?',
        answer: `Unsere gescannte Seite hatte ${page('scan', 'jpg', 72).size} bei 72 dpi, ${page('scan', 'jpg', 150).size} bei 150 und ${page('scan', 'jpg', 300).size} bei 300. Mit 150 dpi hat eine A4-Seite ${page('scan', 'jpg', 150).pixels} Pixel.`,
      },
      {
        question: 'Kann ich aus den JPGs wieder eine PDF machen?',
        answer:
          'Ja, mit „Bilder in PDF umwandeln“. Die Seiten sehen gleich aus, ihr Text lässt sich aber nicht mehr markieren oder durchsuchen. Behalten Sie also das Original.',
      },
      fileUploaded,
    ],
    [
      'Eine Seite ergibt ein JPG. Mehrere bekommen Sie als ZIP, nummeriert nach Seiten.',
      'Links, Formularfelder und durchsuchbarer Text gehören nicht zu einem Bild.',
    ],
  ),
  png: own(
    'Speichern Sie PDF-Seiten als PNG, mit exaktem Text und exakten Linien: jede Seite oder nur die gewählten. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    'PNG-Bilder Ihrer Seiten',
    pageNote,
    [
      `Klein bei Text, groß bei Scans. Mit 300 dpi hatte unsere getippte Seite ${page('typed', 'png', 300).size} und die gescannte ${page('scan', 'png', 300).size}.`,
      'Exakt. Speichern Sie das Bild noch einmal, ändert sich nichts.',
      'Keine. Seiten werden auf Weiß gezeichnet und sehen so auf jedem Hintergrund aus wie Papier.',
      'Text, Tabellen, Diagramme und Pläne, und Bilder, die Sie weiter bearbeiten möchten.',
    ],
    { text: 'Für Scans und Fotos ist dieses Format viel kleiner: {page}', variant: 'jpg' },
    [
      {
        question: 'Welche Auflösung wähle ich für PNG?',
        answer: `150 dpi für Folien und Websites (${page('typed', 'png', 150).pixels} Pixel für eine A4-Seite), 300 dpi zum Drucken oder um Teile auszuschneiden (${page('typed', 'png', 300).pixels} Pixel).`,
      },
      {
        question: 'Ist PNG je besser für einen Scan?',
        answer: `Nur, wenn Sie ihn bearbeiten oder eine Texterkennung darauf anwenden möchten. Er sieht aus wie ein JPG, hat aber bei 150 dpi ${page('scan', 'png', 150).size} statt ${page('scan', 'jpg', 150).size} je Seite.`,
      },
      fileUploaded,
    ],
    [
      'Buchstaben werden in der gewählten Auflösung neu gezeichnet. Getippter Text ist also in jeder scharf.',
      'Eine Seite ergibt ein PNG. Mehrere bekommen Sie als ZIP.',
    ],
  ),
};
