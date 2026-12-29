import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'Convertir PDF a texto gratis - extraer el texto de un PDF',
    description:
      'Extrae el texto de un PDF para copiarlo o guardarlo como archivo TXT. Gratis, sin registro y sin subir nada. No lee texto de escaneos.',
    h1: 'Convertir un PDF a texto',
    intro:
      'Copia el texto de un PDF con un clic, o pasa el PDF a texto plano en un archivo .txt. Recibes las palabras, sin el diseño. No se sube nada.',
    howTo: [
      'Haz clic en Extraer texto y revisa el principio.',
      'Cópialo todo o descarga el archivo .txt.',
    ],
    faq: [
      {
        question: '¿Por qué mi PDF escaneado no da texto?',
        answer:
          'Un escaneo es una foto: se ven letras, pero el archivo no las tiene. Aquí solo pasa a texto lo que en el PDF ya es texto seleccionable, y ves qué páginas no tienen.',
        next: { text: 'Para leer el texto de un escaneo: {page}', tool: 'ocr' },
      },
      {
        question: '¿Salen bien las tildes y la ñ?',
        answer:
          'Normalmente sí. Algunos PDF no dicen qué letra es cada signo. Entonces ves un aviso, y un cuadro o un signo de interrogación en su lugar.',
      },
      {
        question: '¿Qué pasa con las tablas y las columnas?',
        answer:
          'Las columnas van una tras otra. Cada fila de una tabla es una línea, con tabuladores entre celdas, así que las tablas sencillas se pueden pegar en una hoja de cálculo.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. El texto se lee en tu dispositivo.' },
    ],
    goodToKnow: [
      'Las notas al margen y las celdas combinadas pueden salir mal. Revisa nombres, fechas e importes.',
      'Las líneas quedan como en la página, con una línea vacía entre páginas.',
      'El archivo se guarda en UTF-8. Si ves signos raros en lugar de tildes, elige UTF-8 al abrirlo.',
      'Las imágenes, las letras y los colores no caben en un archivo de texto. Guarda el PDF para el diseño.',
    ],
  },
  name: 'PDF a texto',
  summary: 'Copia el texto de un PDF o guárdalo como TXT.',
  keywords: [
    'pdf a txt',
    'extraer texto',
    'copiar texto de pdf',
    'pdf a texto plano',
    'texto seleccionable',
    'palabras',
  ],
  labels: { start: 'Extraer texto', working: 'Extrayendo…', done: 'Texto extraído', options: {} },
  variants: {},
};
