import type { LocalContent } from '../types.ts';

export const compressImage: LocalContent = {
  page: {
    title: 'Comprimir imágenes online gratis - reducir JPG y PNG',
    description:
      'Comprime imágenes sin cambiar su ancho ni su alto. Elige la calidad y compara lo que ocupan antes y después. Gratis y sin subir nada.',
    h1: 'Comprimir una imagen',
    intro:
      'Reduce tus fotos para enviarlas por correo o ponerlas en una web. Elige una calidad: el archivo ocupa menos y la imagen conserva todos sus píxeles. No se sube nada.',
    howTo: [
      'Añade una o varias imágenes.',
      'Elige una calidad. Equilibrada es un buen comienzo.',
      'Haz clic en Comprimir imágenes, compara y descarga.',
    ],
    faq: [
      {
        question: '¿Puedo comprimir una imagen sin perder calidad?',
        answer:
          'Algo se pierde, pero con “Mejor calidad” cuesta verlo. Empieza por Equilibrada y mira caras, letras y cielos. “Archivo más pequeño” es para vistas previas y mensajes.',
      },
      {
        question: '¿Cómo dejo una imagen por debajo de unos KB?',
        answer:
          'Usa “Redimensionar una imagen”. Escribe allí el límite y recibes la mejor calidad que cabe.',
      },
      {
        question: '¿Por qué mi imagen no ocupa menos?',
        answer:
          'Probablemente ya estaba comprimida. Si la versión nueva no es más pequeña, recibes tu original.',
      },
      { question: '¿Se suben mis imágenes?', answer: 'No. Se comprimen en tu dispositivo.' },
    ],
    goodToKnow: [
      'JPG pierde algo de detalle fino. PNG queda en 256 colores y conserva la transparencia. Si tiene menos colores, no pierde nada.',
      'WebP sigue siendo WebP. Los demás formatos pasan a JPG.',
      'Se quitan la ubicación, la fecha y los datos de la cámara, salvo que recibas tu original.',
      'No comprimas un JPG dos veces. Parte del original con una calidad más baja.',
      'Para imprimir, elige “Mejor calidad” o envía el original.',
    ],
  },
  name: 'Comprimir imágenes',
  summary: 'Reduce lo que ocupan tus JPG y PNG.',
  keywords: [
    'comprimir imagen sin perder calidad',
    'comprimir jpg',
    'comprimir png',
    'comprimir foto',
    'reducir peso',
    'bajar peso',
    'webp',
  ],
  labels: {
    start: 'Comprimir imágenes',
    working: 'Comprimiendo…',
    done: 'Tus imágenes están listas',
    options: {
      quality: {
        label: 'Calidad',
        choices: { high: 'Mejor calidad', medium: 'Equilibrada', low: 'Archivo más pequeño' },
        hints: {
          high: 'Cuesta distinguirla de la original.',
          medium: 'Para webs y correo.',
          low: 'Pueden verse marcas. Para vistas previas y mensajes.',
        },
      },
    },
  },
  variants: {},
};
