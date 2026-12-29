import type { LocalContent } from '../types.ts';

export const pdfToWord: LocalContent = {
  page: {
    title: 'PDF a Word gratis - editable, sin registro ni subir archivos',
    description:
      'Pasa un PDF a un archivo de Word que puedes editar, con títulos, listas, tablas e imágenes. Gratis, sin registro y sin subir tu archivo.',
    h1: 'Convertir un PDF a Word editable',
    intro:
      'Pasa un PDF a Word (.docx) y edita su texto. Los títulos, las listas, las tablas y las imágenes también pasan. Antes de empezar ves qué páginas tienen algo que Word no puede recibir.',
    howTo: [
      'Elige un PDF y mira qué quedará fuera.',
      'Haz clic en Convertir a Word.',
      'Compara las páginas que se indican y descarga el archivo.',
    ],
    faq: [
      {
        question: '¿Se verá como mi PDF?',
        answer:
          'No del todo. Recibes texto para editar: cambian los tipos de letra, y las líneas y páginas se cortan en otros sitios. Guarda el PDF si te importa el diseño.',
      },
      {
        question: '¿Puedo convertir un PDF escaneado?',
        answer:
          'No directamente. Un escaneo es una foto de la página y no tiene texto para editar. Antes de empezar ves qué páginas son así.',
      },
      {
        question: '¿Qué pasa con las tablas?',
        answer:
          'Una tabla con líneas alrededor de sus celdas pasa a ser una tabla de Word. Otras quedan muchas veces como líneas con tabuladores, y ves en qué páginas.',
      },
      {
        question: '¿Puedo pasar un PDF a Word gratis y sin programas?',
        answer:
          'Sí. Funciona en el navegador, sin instalar nada y sin cuenta. Para abrir el resultado necesitas un programa que lea archivos .docx.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Se convierte en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Los encabezados, los pies y los números de página quedan fuera. Puedes ponerlos de nuevo en Word.',
      'Los enlaces y los comentarios quedan fuera. Las palabras del enlace se quedan.',
      'Los gráficos dibujados con líneas quedan fuera. Solo pasan sus palabras.',
      'Si tu PDF se abre con contraseña, el archivo de Word se abre sin ella.',
      'El texto se compara con el PDF, pero no su orden. Revisa tú los nombres, los números y las tablas.',
    ],
  },
  name: 'PDF a Word',
  summary: 'Convierte un PDF en un archivo de Word con texto editable.',
  keywords: [
    'pdf a docx',
    'convertir pdf a word',
    'pasar pdf a word',
    'pdf a word gratis sin programas',
    'editar pdf en word',
    'docx',
  ],
  labels: {
    start: 'Convertir a Word',
    working: 'Convirtiendo página por página…',
    done: 'Tu archivo de Word está listo',
    options: {},
    says: {
      text: 'Recibes texto para editar. Cambian los tipos de letra, y las líneas y páginas se cortan en otros sitios.',
      looking: 'Buscando lo que Word no puede recibir',
      found: 'Fuera del archivo de Word',
      nothing: 'No se encontraron escaneos, campos de formulario ni letras ilegibles.',
      scans: 'El texto dentro de imágenes. Sigue siendo imagen.',
      forms: 'Los campos de formulario y lo que se escribió en ellos.',
      unreadable: 'Letras que el PDF no nombra. En su lugar salen otros signos.',
      pages: { one: 'Página {pages}', many: 'Páginas {pages}', other: 'Páginas {pages}' },
      onlyScans: 'Estas páginas son imágenes. Todavía no tienen texto para editar.',
      empty: 'No hay texto en estas páginas.',
      readFirst: 'Para sacar antes el texto de las imágenes, elige allí el archivo otra vez:',
      flattenFirst: 'Para conservar las respuestas, hazlas antes parte de la página:',
      compared: 'El texto del archivo de Word se comparó con el PDF, página por página.',
      same: 'Ninguna página es distinta.',
      differs: 'El texto es distinto al del PDF. Compara estas páginas.',
      tables: 'Tablas que quedaron como líneas con tabuladores.',
      shown: 'La página que ves aquí es de tu PDF.',
    },
  },
  variants: {},
};
