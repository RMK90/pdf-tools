import type { LocalContent, Question } from '../types.ts';

/** Answers that are true with the layout and without it. */
const scanned: Question = {
  question: '¿Puedo convertir un PDF escaneado?',
  answer:
    'No directamente. Un escaneo es una foto de la página y no tiene texto para editar. Antes de empezar ves qué páginas son así.',
  next: { text: 'Si tu PDF es un escaneo, usa {page}.', tool: 'pdf-to-word/scan' },
};
const further: Question = {
  question: '¿Puedo pasar un PDF a Word gratis y sin programas?',
  answer:
    'Sí. Funciona en el navegador, sin instalar nada y sin cuenta. Para abrir el resultado necesitas un programa que lea archivos .docx.',
};
const last: Question = {
  question: '¿Se sube mi archivo?',
  answer: 'No. Se convierte en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
};
const limits = [
  'Los enlaces y los comentarios quedan fuera. Las palabras del enlace se quedan.',
  'Los gráficos dibujados con líneas quedan fuera. Solo pasan sus palabras.',
  'Si tu PDF se abre con contraseña, el archivo de Word se abre sin ella.',
  'El texto se compara con el PDF, pero no su orden. Revisa tú los nombres, los números y las tablas.',
];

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
      scanned,
      {
        question: '¿Qué pasa con las tablas?',
        answer:
          'Una tabla con líneas alrededor de sus celdas pasa a ser una tabla de Word. Otras quedan muchas veces como líneas con tabuladores, y ves en qué páginas.',
      },
      further,
      last,
    ],
    goodToKnow: [
      'Los encabezados, los pies y los números de página quedan fuera. Puedes ponerlos de nuevo en Word.',
      ...limits,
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
      flattenFirst: 'Para conservar las respuestas, hazlas antes parte de la página:',
      compared: 'El texto del archivo de Word se comparó con el PDF, página por página.',
      same: 'Ninguna página es distinta.',
      sameBut: 'Aparte de lo que se nombra abajo, ninguna página es distinta.',
      headers:
        'Líneas que se repiten arriba o abajo en las páginas, como encabezados y números de página.',
      margins: 'Texto inclinado o vertical, como una marca de agua o una nota al margen.',
      differs: 'El texto es distinto al del PDF. Compara estas páginas.',
      tables: 'Tablas que quedaron como líneas con tabuladores.',
      shown: 'La página que ves aquí es de tu PDF.',
    },
    more: {
      option: 'result',
      options: {
        result: {
          label: 'En el archivo de Word',
          choices: { layout: 'Conservar el diseño', text: 'Solo el texto' },
          hints: {
            layout:
              'Los tipos de letra, las tablas, las imágenes, los encabezados y los pies quedan en su sitio, y puedes editarlo todo.',
            text: 'Texto seguido con títulos, listas y tablas, para reescribirlo. Las líneas y páginas se cortan en otros sitios.',
          },
        },
      },
      says: {
        layout:
          'Los tipos de letra que tu equipo no tiene se sustituyen, y los cambios largos empujan hacia abajo lo que sigue.',
      },
      page: {
        description:
          'Pasa un PDF a un archivo de Word que puedes editar y conserva su diseño: tablas, imágenes, encabezados y pies. Gratis y sin subir tu archivo.',
        intro:
          'Pasa un PDF a Word (.docx) y edítalo. Conserva el diseño, con tablas, imágenes, encabezados y pies, o llévate solo el texto. Antes de empezar ves lo que Word no puede recibir.',
        howTo: [
          'Elige un PDF y mira qué quedará fuera.',
          'Conserva el diseño o solo el texto, y haz clic en Convertir a Word.',
          'Compara las páginas que se indican y descarga el archivo.',
        ],
        faq: [
          {
            question: '¿Se verá como mi PDF?',
            answer:
              'En cartas e informes, mucho. Los formularios, las revistas y las páginas muy llenas cambian más y pueden necesitar retoques. Los tipos de letra que tu equipo no tiene se sustituyen.',
          },
          {
            question: '¿Cuándo conviene “Solo el texto”?',
            answer:
              'Cuando quieres reescribir el texto o llevarlo a otro sitio. Recibes títulos, listas, tablas e imágenes, pero las líneas y páginas se cortan en otros sitios.',
          },
          scanned,
          further,
          last,
        ],
        goodToKnow: [
          '“Solo el texto” deja fuera encabezados, pies y números de página, y dice en qué páginas.',
          ...limits,
        ],
      },
    },
    scans: {
      pages: 'Para escaneos',
      choice: 'Mi PDF es un escaneo',
      choiceHint: 'Márcalo antes de elegir el archivo, para leer el texto de sus imágenes.',
      text: 'Las palabras se leen de las imágenes, y las propias imágenes quedan fuera.',
      willRead: 'Imágenes. Se leerá su texto.',
      tickFirst: 'Para obtener su texto, marca “Mi PDF es un escaneo” y elige el archivo otra vez.',
      again: 'Elegir el archivo otra vez',
      ifStopped: 'Si paras, las páginas que no se leyeron siguen siendo imágenes.',
      read: 'Leídas de imágenes. Revisa todos los nombres y números.',
      unread: 'Difíciles de leer. Puede faltar buena parte del texto.',
      notReached: 'No se leyeron, porque paraste. Siguen siendo imágenes.',
      withoutWords: 'Aquí no se encontraron palabras. Una imagen sigue siendo imagen.',
      compared:
        'El texto del archivo de Word se comparó con tu PDF y con lo que se leyó de sus imágenes.',
      noWords: 'No se encontraron palabras en las imágenes, así que no hay nada que editar.',
    },
  },
  variants: {
    scan: {
      title: 'PDF escaneado a Word editable gratis - con OCR',
      description:
        'Edita en Word el texto de un PDF escaneado. Las palabras se leen de las imágenes, en siete idiomas. Gratis y sin subir nada.',
      h1: 'Pasar un PDF escaneado a Word',
      intro:
        'Obtén un archivo de Word (.docx) a partir de un PDF escaneado. El OCR lee las palabras de las imágenes, y quedan como texto editable en párrafos, títulos y listas. No hace falta otra herramienta antes.',
      howTo: [
        'Espera a que el idioma esté listo y elige tu escaneo.',
        'Haz clic en Convertir a Word.',
        'Revisa nombres y números, y descarga el archivo.',
      ],
      faq: [
        {
          question: '¿Qué se pierde de un escaneo?',
          answer:
            'Las fotos, los logotipos, los sellos, las firmas y lo escrito a mano: solo pasan las palabras impresas. La letra antigua o borrosa se lee mal, así que revisa nombres y números.',
        },
        {
          question: '¿Las tablas siguen siendo tablas?',
          answer:
            'A veces. Una tabla con columnas claras puede pasar a ser una tabla de Word. Otras quedan como líneas con tabuladores, y ves en qué páginas.',
        },
        {
          question: '¿Y si solo algunas páginas están escaneadas?',
          answer:
            'Solo se leen esas. Las demás conservan su texto y sus imágenes, y el resultado dice cuáles se leyeron.',
        },
        {
          question: '¿Puede leer dos idiomas en un mismo documento?',
          answer:
            'Sí. Elige el segundo antes de elegir el archivo. Hay español, inglés, árabe, portugués, francés, alemán e italiano.',
        },
        {
          question: '¿Se sube mi escaneo?',
          answer:
            'No. Se lee y se convierte en tu dispositivo. Solo se carga el idioma, antes de que elijas el archivo.',
        },
      ],
      goodToKnow: [
        'Se indican las páginas que costó leer, para que sepas dónde mirar primero.',
        'Si paras a mitad, las páginas ya leídas quedan como texto en Word y las demás como imágenes.',
        'Una página tumbada no se puede leer. Gírala antes con “Girar páginas”.',
        'Las vocales marcadas del árabe no se leen.',
        'Los encabezados, los pies y los números de página quedan fuera.',
      ],
      details: {
        heading: 'Qué pasa con una página escaneada',
        note: 'Probado con páginas de documentos públicos que convertimos en imágenes, en español, inglés y árabe.',
        items: [
          {
            name: 'Cartas e informes',
            text: 'Las líneas se unen de nuevo en párrafos. Solo las de letra claramente más grande pasan a ser títulos, y en un mal escaneo suelen quedar como texto. La negrita y la cursiva se pierden.',
          },
          {
            name: 'Dos columnas',
            text: 'Cada columna se lee de arriba abajo, y en árabe primero la derecha. El archivo de Word también tiene dos columnas.',
          },
          {
            name: 'Listas',
            text: 'Los números y los puntos delante de las líneas forman una lista en Word. Si un número se leyó mal, esa línea queda como párrafo normal.',
          },
        ],
        next: {
          text: '¿Puedes seleccionar las palabras de tu PDF? Entonces no hay nada que leer, y {page} es más rápido.',
        },
      },
      keywords: [
        'pdf escaneado a word',
        'pasar pdf escaneado a word editable',
        'ocr pdf a word',
        'escaneo a word',
        'pdf imagen a word',
      ],
    },
  },
};
