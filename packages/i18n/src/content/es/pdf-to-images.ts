import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Haz clic en las páginas que quieres, o déjalas todas.',
  'Elige una resolución.',
  'Haz clic en Convertir en imágenes y descarga.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `PDF a ${format} online gratis - convertir sin registro`,
  h1: `Convertir PDF a ${format}`,
  intro: `Convierte cada página de tu PDF en una imagen ${format}. ${line} No se sube nada.`,
  howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
    title: 'Convertir PDF a imagen gratis - PDF a JPG o PNG',
    description:
      'Convierte las páginas de un PDF en imágenes JPG o PNG, hasta 300 dpi. Todas o solo las que elijas. Gratis, sin registro y sin subir nada.',
    h1: 'Convertir un PDF a imágenes',
    intro:
      'Pasa un PDF a imagen en alta calidad: todas las páginas o solo las que elijas, en JPG o PNG. No se sube nada.',
    howTo: [
      'Elige las páginas, o déjalas todas.',
      'Elige JPG o PNG y una resolución.',
      'Haz clic en Convertir en imágenes y descarga.',
    ],
    faq: [
      {
        question: '¿Elijo JPG o PNG?',
        answer:
          'JPG para fotos y escaneos: ocupa poco. PNG para texto y dibujos: los bordes quedan limpios, pero ocupa más.',
      },
      {
        question: '¿Cómo paso un PDF a imagen sin perder calidad?',
        answer:
          'Elige PNG y 300 dpi, que también sirven para imprimir. Con 150 dpi se ve nítido en casi todas las pantallas, y 72 dpi basta para una vista rápida.',
      },
      {
        question: '¿Puedo sacar así las fotos de un PDF?',
        answer: 'No. Recibes una imagen de cada página entera, no las fotos sueltas que contiene.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer: 'No. Las imágenes se crean en tu dispositivo.',
      },
    ],
    goodToKnow: [
      'Las páginas muy grandes, como los pósteres, pueden no caber en la memoria del navegador a 300 dpi. Una resolución más baja ayuda.',
      'El texto de una imagen no se puede seleccionar ni buscar, y los enlaces dejan de funcionar. Guarda el PDF.',
      'Las páginas siempre tienen fondo blanco, también en PNG.',
      'Las respuestas de un formulario y los comentarios de una página salen en su imagen.',
    ],
  },
  name: 'PDF a imágenes',
  summary: 'Guarda las páginas de un PDF en JPG o PNG.',
  keywords: [
    'pdf a jpg',
    'pdf a png',
    'jpeg',
    'foto',
    'exportar',
    'pdf a imagen',
    'sin perder calidad',
    'alta calidad',
  ],
  labels: {
    start: 'Convertir en imágenes',
    working: 'Convirtiendo…',
    done: 'Tus imágenes están listas',
    options: {
      format: {
        label: 'Formato',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: { jpg: 'Ocupa poco. Para fotos y escaneos.', png: 'Exacto, pero ocupa más.' },
      },
      dpi: {
        label: 'Resolución',
        choices: { '72': '72 dpi', '150': '150 dpi', '300': '300 dpi' },
        hints: {
          '72': 'Para una vista rápida en pantalla.',
          '150': 'Nítido en casi todas las pantallas.',
          '300': 'Para imprimir.',
        },
      },
    },
  },
  variants: {
    jpg: variant('JPG', pdfToPicturesFacts.jpg, 'Un JPG ocupa poco y se abre en todas partes.'),
    png: variant('PNG', pdfToPicturesFacts.png, 'PNG mantiene nítidos el texto y los dibujos.'),
  },
};
