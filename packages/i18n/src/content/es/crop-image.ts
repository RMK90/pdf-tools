import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Recortar imagen online gratis - a medida o en círculo',
    description:
      'Recorta una imagen con un recuadro o a una medida exacta, en píxeles o en centímetros. También en círculo. Gratis y sin subir tu foto.',
    h1: 'Recortar una imagen',
    intro:
      'Dibuja un recuadro sobre la parte que quieres, elige una forma como cuadrado o círculo, o pon una medida exacta, por ejemplo 4 × 6 cm. No se sube nada.',
    howTo: [
      'Dibuja un recuadro y arrastra sus esquinas para ajustarlo.',
      'O elige una forma o medida, como Cuadrado o 4 × 6 cm.',
      'Haz clic en Recortar imagen y descarga.',
    ],
    faq: [
      {
        question: '¿Cómo recorto una foto a 4 × 6 cm?',
        answer:
          'Elige “4 × 6 cm” y mueve el recuadro. La imagen se guarda a 300 dpi, así que sale con esa medida si imprimes a tamaño real.',
      },
      {
        question: '¿Cómo recorto una imagen en círculo?',
        answer:
          'Elige Círculo. Recibes un PNG con las esquinas transparentes, algo que JPG no admite.',
      },
      {
        question: '¿Se ve peor la foto después?',
        answer:
          'No con forma libre o fija: los píxeles que conservas no cambian. Con una medida exacta, un recuadro pequeño hay que ampliarlo, y se te avisa cuando ocurre.',
      },
      {
        question: '¿Sirve para una foto de pasaporte?',
        answer:
          'Recibes la medida que eliges, nada más. Las normas cambian según el país, así que mira qué te piden.',
      },
      { question: '¿Se sube mi imagen?', answer: 'No. Se recorta en tu dispositivo.' },
    ],
    goodToKnow: [
      'La parte que quitas no está en el archivo nuevo, ni tampoco la ubicación y los datos de la cámara. Tu original no cambia.',
      'Con el teclado, Tab lleva al recuadro, las flechas lo mueven y Mayús con una flecha cambia su tamaño.',
    ],
  },
  name: 'Recortar imagen',
  summary: 'Recorta una parte, una medida exacta o un círculo.',
  keywords: [
    'recortar foto',
    'recortar imagen en círculo',
    'redonda',
    'cuadrada',
    '4x6',
    'cortar',
    'recorte',
  ],
  labels: {
    start: 'Recortar imagen',
    working: 'Recortando…',
    done: 'Tu imagen está lista',
    options: {
      shape: {
        label: 'Forma y medida',
        choices: {
          free: 'Libre',
          '1x1': 'Cuadrado',
          '4x5': '4:5',
          '3x2': '3:2',
          '16x9': '16:9',
          '9x16': '9:16',
          round: 'Círculo',
          '4x6cm': '4 × 6 cm',
          cm: 'Centímetros',
          pixels: 'Píxeles',
        },
      },
      widthCm: { label: 'Ancho en centímetros' },
      heightCm: { label: 'Alto en centímetros' },
      width: { label: 'Ancho en píxeles' },
      height: { label: 'Alto en píxeles' },
      format: {
        label: 'Formato',
        choices: { same: 'El mismo que la original', jpg: 'JPG', png: 'PNG' },
      },
    },
  },
  variants: idPhotoPages,
};
