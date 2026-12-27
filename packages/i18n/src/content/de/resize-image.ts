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
    intro: `Bringen Sie ein Foto auf höchstens ${size}, in der besten Qualität, die hineinpasst. Nichts wird hochgeladen.`,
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
    intro: `Ihr Bild wird genau ${String(width)} Pixel breit und ${String(height)} Pixel hoch. Zeigen Sie es ganz, mit Platz darum, oder füllen Sie das Maß aus und schneiden Sie die Seiten ab. Nichts wird hochgeladen.`,
    howTo: [
      'Passt die Form nicht, zeigen Sie alles oder füllen Sie das Maß aus.',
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
      'Geben Sie ein genaues Maß in Pixeln vor, eine Grenze für die Dateigröße in KB, oder beides. Das Bild wird nur so weit komprimiert wie nötig. Nichts wird hochgeladen.',
    howTo: [
      'Geben Sie ein Maß in Pixeln ein, eine Grenze in KB oder beides.',
      'Klicken Sie auf „Bildgröße ändern“, vergleichen Sie und laden Sie es herunter.',
    ],
    faq: [
      {
        question: 'Kann ich ein Bild verkleinern ohne Qualitätsverlust?',
        answer:
          'Nicht ganz: Weniger Pixel oder KB kosten immer Einzelheiten. Bei einer Grenze unter „Höchste Dateigröße (KB)“ sinkt die Qualität nur so weit wie nötig.',
      },
      {
        question: 'Mein Formular verlangt genaue Pixel. Was gebe ich ein?',
        answer:
          'Öffnen Sie das Schloss und geben Sie Breite und Höhe ein. Passt die Form nicht, fügt „Ganzes Bild zeigen“ weißen Platz hinzu, und „Maß ausfüllen“ schneidet die Seiten ab.',
      },
      {
        question: 'Lässt sich jedes Bild beliebig klein machen?',
        answer:
          'Fast jedes, doch kleine Grenzen kosten Einzelheiten. Geht es nicht, bekommen Sie die kleinste Fassung und ihre Größe. Nehmen Sie JPG, denn bei PNG lässt sich die Qualität nicht senken.',
      },
      {
        question: 'Wird mein Bild hochgeladen?',
        answer: 'Nein. Es wird auf Ihrem Gerät geändert.',
      },
    ],
    goodToKnow: [
      'JPG, PNG, WebP, GIF und BMP gehen, HEIC in Browsern, die es anzeigen, etwa Safari. Sie bekommen JPG oder PNG.',
      'Ort, Datum und Kameradaten werden entfernt.',
      'Bei genauen Pixeln und enger Grenze zugleich kann das Ergebnis weniger Pixel haben als verlangt. Sein Maß wird angezeigt.',
      'Ein KB sind hier 1.000 Byte. Das Ergebnis passt also auch dort, wo mit 1.024 gerechnet wird.',
    ],
  },
  name: 'Bildgröße ändern',
  summary: 'Genaue Pixelmaße oder eine Grenze, etwa 100 KB.',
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
      kilobytes: { label: 'Höchste Dateigröße (KB)' },
      fit: {
        label: 'Wenn die Form nicht passt',
        choices: { fit: 'Ganzes Bild zeigen', crop: 'Maß ausfüllen' },
        hints: { fit: 'Fügt Platz um das Bild hinzu.', crop: 'Schneidet die Seiten ab.' },
      },
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Kleine Dateien. Durchsichtige Stellen werden weiß.',
          png: 'Exakt, aber größer. Behält durchsichtige Stellen.',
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
