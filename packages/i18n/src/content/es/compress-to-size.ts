import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const size = `${String(amount)} ${unit}`;
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `Comprimir PDF a ${size} online gratis`,
    h1: `Comprimir un PDF a ${size}`,
    intro: `Obtén un PDF de ${size} o menos, con la mejor calidad posible. El texto, los enlaces y los marcadores no cambian.`,
    howTo: [
      `Deja el tamaño en ${size} o escribe otro.`,
      'Haz clic en Comprimir PDF, compara y descarga.',
    ],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'Comprimir PDF a un tamaño concreto - de 100 KB a 10 MB',
    description:
      'Comprime PDF al tamaño que pide un formulario, como 200 KB o 1 MB, con la mejor calidad posible. Gratis, sin registro y sin subir nada.',
    h1: 'Comprimir un PDF a un tamaño concreto',
    intro:
      'Escribe un límite en KB o MB y obtén la mejor calidad posible. El texto sigue nítido y se puede buscar.',
    howTo: [
      'Escribe el tamaño máximo, en KB o MB.',
      'Haz clic en Comprimir PDF, compara y descarga.',
    ],
    faq: [
      {
        question: '¿Obtengo el tamaño exacto?',
        answer:
          'El archivo tiene como máximo ese tamaño, normalmente algo menos. Nunca se supera el límite sin avisarte.',
      },
      {
        question: '¿Y si no puedo comprimir mi PDF a 2 MB o al tamaño que necesito?',
        answer:
          'Obtienes la versión más pequeña y ves su tamaño. Prueba con escala de grises o divide el PDF en dos. Convertir cada página en imagen es el último recurso.',
      },
      {
        question: '¿1 MB son 1000 o 1024 KB?',
        answer:
          'Aquí, un KB son 1000 bytes y un MB son 1000 KB. Los sitios que cuentan 1024 admiten un poco más, así que tu archivo también cabe allí.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer: 'No. Todas las versiones se crean y se miden en tu dispositivo.',
      },
    ],
    goodToKnow: [
      'Se crean hasta cinco versiones y obtienes la mejor que cabe. Si tu archivo ya cabe, sus imágenes no se tocan.',
      'Las imágenes bajan como mucho a 72 dpi. El texto, las fuentes y los dibujos no se reducen, así que algunos archivos no pueden ocupar muy poco.',
      'Convertir las páginas en imágenes quita enlaces, comentarios y campos, y el texto ya no se puede seleccionar ni buscar.',
      'Un archivo protegido conserva su contraseña.',
    ],
  },
  name: 'Comprimir a un tamaño',
  summary: 'Comprime un PDF al tamaño que elijas.',
  keywords: [
    'reducir a',
    'límite',
    'tamaño exacto',
    'tamaño máximo',
    '100 KB',
    '200 KB',
    '300 KB',
    '500 KB',
    '1 MB',
    '2 MB',
    '3 MB',
    '5 MB',
    '10 MB',
    'kilobytes',
    'megabytes',
    'menos peso',
  ],
  labels: {
    start: 'Comprimir PDF',
    working: 'Comprimiendo…',
    done: 'Tu PDF está listo',
    options: {
      target: { label: 'Tamaño máximo' },
      unit: { label: 'Unidad', choices: { kb: 'KB', mb: 'MB' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
