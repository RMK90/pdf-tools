import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'Convertir PDF a texto gratis - extraer el texto de un PDF',
    description:
      'Extrae el texto de un PDF para copiarlo o guardarlo como archivo TXT. Gratis, sin registro y sin subir nada. No lee texto de escaneos.',
    h1: 'Convertir un PDF a texto',
    intro:
      'Copia todas las palabras del archivo o guárdalas como texto sin formato. El diseño, las imágenes y los tipos de letra no se incluyen.',
    howTo: [
      'Haz clic en Extraer texto y revisa el principio.',
      'Cópialo todo o descarga el archivo .txt.',
    ],
    faq: [
      {
        question: '¿Por qué no se extrae texto de mi PDF escaneado?',
        answer:
          'Un escaneo es una foto: se ven letras, pero el archivo no las tiene. Aquí solo se pasa a texto lo que en el PDF ya es seleccionable, y ves qué páginas no tienen texto.',
        next: { text: 'Para leer el texto de un escaneo: {page}', tool: 'ocr' },
      },
      {
        question: '¿Salen bien las tildes y la ñ?',
        answer:
          'Normalmente sí. Algunos PDF no identifican todos sus caracteres. Entonces ves un aviso, y un cuadro o un signo de interrogación en su lugar.',
      },
      {
        question: '¿Qué pasa con las tablas y columnas al pasar un PDF a texto plano?',
        answer:
          'Las columnas van una tras otra. Cada fila de una tabla es una línea, con tabuladores entre celdas, así que las tablas sencillas se pueden pegar en una hoja de cálculo.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. El texto se lee en tu dispositivo.' },
    ],
    goodToKnow: [
      'Las notas al margen y las celdas combinadas pueden tener errores. Revisa nombres, fechas e importes.',
      'Las líneas quedan como en la página, con una línea vacía entre páginas.',
      'El archivo se guarda en UTF-8. Si ves caracteres extraños en lugar de tildes, elige UTF-8 al abrirlo.',
      'Un archivo de texto no guarda imágenes, tipos de letra ni colores. Conserva el PDF para el diseño.',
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
