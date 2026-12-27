import type { LocalContent, OptionLabels } from '../types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<string, OptionLabels>> = {
  grayscale: { label: 'Pasar las imágenes a escala de grises' },
  stripMetadata: { label: 'Quitar título, autor y otros metadatos' },
};

export const compress: LocalContent = {
  page: {
    title: 'Comprimir PDF online gratis - reducir el tamaño del PDF',
    description:
      'Comprime un PDF para enviarlo por correo o subirlo a un formulario, y elige cuánto reducirlo. El texto sigue nítido. Gratis y sin registro.',
    h1: 'Comprimir un PDF',
    intro:
      'Reduce el tamaño de un PDF encogiendo sus imágenes. El texto sigue nítido y se puede buscar, y comparas la primera página antes de descargar. No se sube nada.',
    howTo: [
      'Añade tu PDF.',
      'Elige un nivel. Equilibrada sirve para casi todo.',
      'Haz clic en Comprimir PDF, compara y descarga.',
    ],
    faq: [
      {
        question: '¿Qué nivel elijo?',
        answer:
          'Equilibrada sirve para casi todo y se ve bien en pantalla (150 dpi). Ligera es para imprimir (220 dpi). Para comprimir un PDF al máximo, elige Fuerte (100 dpi).',
      },
      {
        question: '¿Cuánto se reduce?',
        answer:
          'Depende del archivo. Los escaneos y los PDF con muchas fotos suelen quedar en una fracción. Uno de solo texto apenas cambia. Ves los dos tamaños antes de descargar.',
      },
      {
        question: '¿Puedo reducir el tamaño de un PDF sin perder calidad?',
        answer:
          'El texto, los enlaces, los marcadores y los campos no pierden nada. Las imágenes sí pierden detalle: con Ligera cuesta verlo, incluso en papel.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. Se comprime en tu dispositivo.' },
    ],
    goodToKnow: [
      'Si el resultado no ocupa menos, recibes tu original.',
      'Un archivo protegido conserva su contraseña.',
      '¿Necesitas un tamaño concreto, como menos de 200 KB? Usa “Comprimir a un tamaño”.',
      'Los escaneos en blanco y negro, las zonas transparentes y los adjuntos no se tocan.',
      'Comprime una sola vez, desde el original. Repetirlo resta calidad y ahorra poco.',
    ],
  },
  name: 'Comprimir PDF',
  summary: 'Reduce lo que ocupa un PDF. El texto sigue nítido.',
  keywords: [
    'reducir',
    'reducir tamaño pdf',
    'sin perder calidad',
    'al máximo',
    'más pequeño',
    'menos peso',
    'bajar peso',
    'optimizar',
    'aligerar',
    'correo',
  ],
  labels: {
    start: 'Comprimir PDF',
    working: 'Comprimiendo…',
    done: 'Tu PDF está listo',
    options: {
      preset: {
        label: 'Nivel de compresión',
        choices: { light: 'Ligera', balanced: 'Equilibrada', strong: 'Fuerte' },
        hints: {
          light: 'Las imágenes siguen nítidas, también en papel.',
          balanced: 'Las imágenes se ven bien en pantalla. Para correo y formularios.',
          strong: 'El archivo más pequeño. Las imágenes pierden detalle al acercarte.',
        },
      },
      ...extraLabels,
    },
  },
  variants: {},
};
