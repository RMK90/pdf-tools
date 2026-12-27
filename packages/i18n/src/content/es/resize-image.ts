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
    title: `Comprimir imagen a ${size} gratis - reducir una foto`,
    h1: `Comprimir una imagen a ${size}`,
    intro: `Deja una foto en ${size} o menos, con la mejor calidad que cabe. No se sube nada.`,
    howTo: [
      `Deja el límite en ${size}. Añade una medida en píxeles si hace falta.`,
      'Haz clic en Redimensionar imagen, compara y descarga.',
    ],
    ...ownText(sizeId(amount, unit)),
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const size = `${String(width)} x ${String(height)}`;
  return {
    title: `Redimensionar imagen a ${size} píxeles online gratis`,
    h1: `Redimensionar una imagen a ${size} píxeles`,
    intro: `Recibe una imagen de ${String(width)} píxeles de ancho y ${String(height)} de alto, exactos. Muéstrala entera con espacio alrededor, o llena la medida y corta los lados. No se sube nada.`,
    howTo: [
      'Si la forma no coincide, muestra la imagen entera o llena la medida.',
      'Haz clic en Redimensionar imagen, compara y descarga.',
    ],
    ...ownText(`${String(width)}x${String(height)}`),
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'Redimensionar imagen online gratis - en píxeles o en KB',
    description:
      'Redimensiona una imagen a los píxeles exactos, o reduce lo que ocupa a un límite en KB para un formulario. Gratis, sin registro y sin subir nada.',
    h1: 'Redimensionar una imagen',
    intro:
      'Aquí puedes cambiar el tamaño de una imagen en píxeles, reducir lo que ocupa en KB, o las dos cosas. Para comprimirla, escribe lo máximo que puede ocupar. No se sube nada.',
    howTo: [
      'Escribe una medida en píxeles, un límite en KB o ambos.',
      'Haz clic en Redimensionar imagen, compara y descarga.',
    ],
    faq: [
      {
        question: '¿Cómo dejo una imagen en menos de unos KB?',
        answer:
          'Escribe el límite en “Tamaño máximo (KB)”. La calidad del JPG baja solo lo necesario. Si no basta, la imagen también pierde píxeles.',
      },
      {
        question: 'Me piden unos píxeles exactos. ¿Qué escribo?',
        answer:
          'Abre el candado y escribe el ancho y el alto. Si la forma no coincide, “Mostrar la imagen entera” añade espacio blanco alrededor y “Llenar la medida” corta los lados.',
      },
      {
        question: '¿Cualquier imagen puede ocupar muy poco?',
        answer:
          'Casi cualquiera, pero a costa de detalle. Si no es posible, recibes la versión más pequeña y ves su tamaño. Elige JPG, porque PNG no puede bajar la calidad.',
      },
      { question: '¿Se sube mi imagen?', answer: 'No. Se redimensiona en tu dispositivo.' },
    ],
    goodToKnow: [
      'Sirven JPG, PNG, WebP, GIF y BMP, y también HEIC en navegadores que lo muestran, como Safari. Recibes un JPG o un PNG.',
      'Se quitan la ubicación, la fecha y los datos de la cámara.',
      'Con píxeles exactos y un límite muy bajo a la vez, el resultado puede tener menos píxeles de los que pediste. Ves su medida.',
      'Aquí un KB son 1000 bytes, así que el resultado también cabe donde se cuentan 1024.',
    ],
  },
  name: 'Redimensionar imagen',
  summary: 'Da a una imagen unos píxeles exactos o un límite, como 100 KB.',
  keywords: [
    'cambiar tamaño de imagen',
    'foto',
    'píxeles',
    'dimensiones',
    'medidas',
    'reducir imagen',
    'comprimir imagen',
    'jpg',
    'png',
    'KB',
    'peso',
  ],
  labels: {
    start: 'Redimensionar imagen',
    working: 'Redimensionando…',
    done: 'Tu imagen está lista',
    options: {
      width: { label: 'Ancho (píxeles)' },
      height: { label: 'Alto (píxeles)' },
      kilobytes: { label: 'Tamaño máximo (KB)' },
      fit: {
        label: 'Si la forma no coincide',
        choices: { fit: 'Mostrar la imagen entera', crop: 'Llenar la medida' },
        hints: { fit: 'Añade espacio alrededor.', crop: 'Corta los lados.' },
      },
      format: {
        label: 'Formato',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Ocupa poco. Lo transparente se vuelve blanco.',
          png: 'Exacto, pero ocupa más. Conserva la transparencia.',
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
