import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Arrastra las imágenes hasta dejarlas en orden.',
  'Elige un tamaño de página y un margen.',
  'Haz clic en Crear PDF y descarga.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `${format} a PDF online gratis - convertir sin registro`,
  h1: `Convertir ${format} a PDF`,
  intro: `Convierte una o varias imágenes ${format} en un PDF, una por página. ${line}`,
  howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'Convertir imagen a PDF gratis - JPG, PNG y WebP a PDF',
    description:
      'Convierte imágenes JPG, PNG y WebP en un PDF, una por página y en el orden que quieras. Gratis, sin registro y sin subir tus fotos.',
    h1: 'Convertir imágenes a PDF',
    intro:
      'Junta varias imágenes en un solo PDF, una por página. Las fotos conservan su calidad y aparecen derechas.',
    howTo,
    faq: [
      {
        question: '¿Qué formatos de imagen sirven?',
        answer:
          'JPG, PNG, WebP, GIF y BMP. Las fotos HEIC de un iPhone funcionan en navegadores que las muestran, como Safari. En los demás, guárdalas antes en JPG.',
      },
      {
        question: '¿Mis fotos pierden calidad?',
        answer:
          'JPG y PNG, no: se conserva cada píxel. WebP y HEIC se guardan de nuevo con calidad alta, y no deberías notar la diferencia.',
      },
      {
        question: '¿Puedo poner varias imágenes en una página?',
        answer: 'No. Cada imagen va en su propia página, en el orden de la lista.',
      },
      { question: '¿Se suben mis imágenes?', answer: 'No. El PDF se crea en tu dispositivo.' },
    ],
    goodToKnow: [
      'La ubicación, la fecha y los datos de la cámara de una foto no se guardan en el PDF.',
      'Las zonas transparentes siguen así, y de un GIF animado solo se usa el primer fotograma.',
      'Las fotos WebP y HEIC muy grandes pueden perder algo de resolución en un teléfono.',
      'El PDF ocupa más o menos lo mismo que sus imágenes. Comprímelo después si un formulario limita el tamaño.',
    ],
  },
  name: 'Imágenes a PDF',
  summary: 'Junta varias imágenes en un solo PDF.',
  keywords: [
    'jpg a pdf',
    'jpeg',
    'png',
    'webp',
    'foto a pdf',
    'fotos',
    'escanear',
    'pasar a pdf',
    'imagen a pdf',
  ],
  labels: {
    start: 'Crear PDF',
    working: 'Creando tu PDF…',
    done: 'Tu PDF está listo',
    options: {
      page: {
        label: 'Tamaño de página',
        choices: { image: 'Como la imagen', a4: 'A4', letter: 'Carta' },
      },
      orientation: {
        label: 'Orientación',
        choices: { auto: 'Según cada imagen', portrait: 'Vertical', landscape: 'Horizontal' },
      },
      margin: {
        label: 'Margen',
        choices: { none: 'Sin margen', small: 'Pequeño', large: 'Grande' },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'Las fotos se añaden sin cambios ni pérdida de calidad.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Se conservan todos los píxeles y también la transparencia.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      'Útil para imágenes guardadas de una web, que muchos programas no abren.',
    ),
  },
};
