import { pictureSizes } from './picture-sizes.ts';
import { pictureSizeList, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const size = `${String(amount)} ${unit}`;
  return {
    title: `Bild auf ${size} komprimieren kostenlos - Foto verkleinern`,
    h1: `Bild auf ${size} komprimieren`,
    intro: `Bringen Sie ein Foto auf höchstens ${size}, in der besten Qualität, die hineinpasst.`,
    howTo: [
      `Lassen Sie die Grenze bei ${size}. Geben Sie bei Bedarf Pixelmaße ein.`,
      'Klicken Sie auf „Bildgröße ändern“, vergleichen Sie und laden Sie es herunter.',
    ],
    ...ownText(sizeId(amount, unit)),
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const size = `${String(width)} x ${String(height)}`;
  return {
    title: `Bildgröße auf ${size} Pixel ändern - kostenlos online`,
    h1: `Bildgröße auf ${size} Pixel ändern`,
    intro: `Ihr Bild wird genau ${String(width)} Pixel breit und ${String(height)} Pixel hoch. Zeigen Sie es ganz, mit einem Rand darum, oder füllen Sie die Fläche aus und schneiden Sie die Seiten ab.`,
    howTo: [
      'Zeigen Sie das ganze Bild, oder füllen Sie die Fläche aus.',
      'Klicken Sie auf „Bildgröße ändern“, vergleichen Sie und laden Sie es herunter.',
    ],
    ...ownText(`${String(width)}x${String(height)}`),
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'Bild verkleinern online kostenlos - Pixel oder KB',
    description:
      'Ändern Sie die Größe eines Bildes: genaue Pixelmaße oder eine Grenze in KB, etwa für ein Formular. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'Bildgröße ändern',
    intro:
      'Geben Sie eine genaue Größe in Pixeln vor, eine Grenze in KB oder beides. Mit einer Grenze bekommen Sie die beste Qualität, die hineinpasst.',
    howTo: [
      'Geben Sie eine Größe in Pixeln, eine Grenze in KB oder beides ein.',
      'Klicken Sie auf „Bildgröße ändern“, vergleichen Sie und laden Sie es herunter.',
    ],
    faq: [
      {
        question: 'Kann ich ein Bild verkleinern ohne Qualitätsverlust?',
        answer:
          'Nicht ganz: Weniger Pixel oder KB kosten immer Details. Mit „Maximale Dateigröße (KB)“ sinkt die Qualität nur so weit wie nötig. Reicht das nicht, fallen auch Pixel weg.',
      },
      {
        question: 'Mein Formular verlangt genaue Pixel. Was gebe ich ein?',
        answer:
          'Öffnen Sie das Schloss und geben Sie Breite und Höhe ein. Stimmt das Seitenverhältnis nicht, ergänzt „Ganzes Bild zeigen“ einen weißen Rand, und „Fläche ausfüllen“ schneidet die Seiten ab.',
      },
      {
        question: 'Lässt sich jedes Bild beliebig klein machen?',
        answer:
          'Fast jedes, aber enge Grenzen kosten Details. Klappt es nicht, bekommen Sie die kleinste Version und sehen ihre Größe. Nehmen Sie JPG, denn bei PNG lässt sich die Qualität nicht senken.',
      },
      {
        question: 'Wird mein Bild hochgeladen?',
        answer: 'Nein. Es wird auf Ihrem Gerät geändert.',
      },
    ],
    goodToKnow: [
      'Unterstützt werden JPG, PNG, WebP, GIF und BMP, dazu HEIC in Browsern, die es anzeigen können, etwa Safari. Sie bekommen ein JPG oder PNG.',
      'Ort, Datum und Kameradaten werden entfernt.',
      'Bei genauen Pixeln und enger Grenze zugleich kann das Ergebnis weniger Pixel haben als verlangt. Seine Größe wird angezeigt.',
      'Ein KB sind hier 1.000 Byte. Das Ergebnis passt also auch dort, wo mit 1.024 gerechnet wird.',
    ],
  },
  name: 'Bildgröße ändern',
  summary: 'Ein Bild auf Pixelmaße oder eine Dateigröße bringen.',
  keywords: [
    'bild verkleinern ohne qualitätsverlust',
    'foto',
    'pixel',
    'abmessungen',
    'auflösung ändern',
    'bildgroesse',
    'skalieren',
    'jpg',
    'png',
    'KB',
    'bild komprimieren',
  ],
  labels: {
    start: 'Bildgröße ändern',
    working: 'Bildgröße wird geändert…',
    done: 'Ihr Bild ist fertig',
    options: {
      width: { label: 'Breite (Pixel)' },
      height: { label: 'Höhe (Pixel)' },
      kilobytes: { label: 'Maximale Dateigröße (KB)' },
      fit: {
        label: 'Bei anderem Seitenverhältnis',
        choices: { fit: 'Ganzes Bild zeigen', crop: 'Fläche ausfüllen' },
        hints: { fit: 'Ergänzt einen Rand um das Bild.', crop: 'Schneidet die Seiten ab.' },
      },
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Kleine Dateien. Transparente Bereiche werden weiß.',
          png: 'Exakt, aber größer. Transparenz bleibt erhalten.',
        },
      },
    },
  },
  variants: {
    ...Object.fromEntries(
      pictureSizeList.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
    ),
    '480x640': inPixels(480, 640),
  },
};
