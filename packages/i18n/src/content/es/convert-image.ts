import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: 'Convertidor de imágenes gratis - JPG, PNG, WebP y más',
    description:
      'Convierte imágenes a JPG, PNG o WebP, una o muchas a la vez. También lee GIF y BMP. Gratis, sin registro y sin subir tus fotos.',
    h1: 'Convertir una imagen',
    intro:
      'Aquí puedes convertir una imagen a JPG, a PNG o a WebP, o muchas a la vez. Todo ocurre en tu navegador, así que no se sube nada.',
    howTo: [
      'Añade imágenes, aunque sean de formatos distintos.',
      'Elige el formato nuevo.',
      'Haz clic en Convertir imágenes y descarga cada una o un ZIP.',
    ],
    faq: [
      {
        question: '¿Qué formato elijo?',
        answer:
          'JPG para fotos: ocupa poco y se acepta en todas partes. PNG para capturas y logos: es exacto y admite transparencia. WebP para la web: suele ocupar menos, pero no todos los programas lo abren.',
      },
      {
        question: '¿Pierden calidad las imágenes?',
        answer:
          'En PNG, no. JPG y WebP se guardan con calidad alta, y no deberías notar la diferencia.',
      },
      {
        question: '¿Convertir a PNG quita el fondo?',
        answer:
          'No. Las zonas transparentes siguen así en PNG y WebP, y se vuelven blancas en JPG, pero no se crean nuevas.',
      },
      { question: '¿Se suben mis imágenes?', answer: 'No. Se convierten en tu dispositivo.' },
    ],
    goodToKnow: [
      'Lee JPG, JPEG, JFIF, PNG, WebP, GIF y BMP. AVIF y HEIC solo funcionan en navegadores que pueden mostrarlos.',
      'Se quitan la ubicación y los datos de la cámara. Una imagen que ya está en el formato elegido vuelve intacta, con sus datos.',
      'Algunos navegadores no pueden guardar WebP. Verás un aviso, no un archivo en otro formato.',
      '¿Quieres las imágenes en un solo documento? Conviértelas en un PDF.',
    ],
  },
  name: 'Convertir imágenes',
  summary: 'Pasa imágenes a JPG, PNG o WebP, muchas a la vez.',
  keywords: [
    'convertir imagen a jpg',
    'convertir imagen a png',
    'convertidor',
    'jpeg',
    'webp',
    'jfif',
    'avif',
    'gif',
    'bmp',
    'cambiar formato',
    'foto',
  ],
  labels: {
    start: 'Convertir imágenes',
    working: 'Convirtiendo…',
    done: 'Tus imágenes están listas',
    options: {
      format: {
        label: 'Formato nuevo',
        choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
        hints: {
          jpg: 'Ocupa poco, para fotos. Lo transparente se vuelve blanco.',
          png: 'Exacto, para dibujos y capturas. No quita el fondo.',
          webp: 'Suele ser el que menos ocupa. No todos los programas lo abren.',
        },
      },
    },
  },
  variants: convertImagePages,
};
