import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF a Excel gratis - sin registro ni subir archivos',
    description:
      'Pasa las tablas de un PDF a un archivo de Excel con números para calcular, una hoja por tabla. Gratis, sin registro y sin subir tu archivo.',
    h1: 'Convertir las tablas de un PDF a Excel',
    intro:
      'Pasa las tablas de un PDF a Excel (.xlsx) y calcula con sus números. Cada tabla tiene su hoja, con el número de su página, o las pones en una sola hoja. Antes de empezar ves en qué páginas se encontraron tablas.',
    howTo: [
      'Elige un PDF y mira dónde están sus tablas.',
      'Haz clic en Convertir a Excel.',
      'Compara las páginas que se indican y descarga el archivo.',
    ],
    faq: [
      {
        question: '¿Qué no puede pasar?',
        answer:
          'Una tabla sin líneas entre sus celdas muchas veces no se reconoce. Ves en qué páginas algo parecía una tabla, y puedes pasar páginas enteras como filas.',
      },
      {
        question: '¿Puedo calcular con los números?',
        answer:
          'Normalmente sí. Los importes y porcentajes pasan a ser números. Los códigos, los teléfonos y lo que empieza por cero siguen como texto, para no perder ninguna cifra.',
      },
      {
        question: '¿Por qué algunos números y fechas siguen como texto?',
        answer:
          '1.234 puede ser mil o una fracción, y 03/04/2026, marzo o abril. Si ni la tabla ni el archivo lo aclaran, la celda sigue como texto.',
      },
      {
        question: '¿Puedo convertir un PDF escaneado?',
        answer:
          'No directamente. Un escaneo es una foto de la página y no tiene texto que pasar. Antes de empezar ves qué páginas son así.',
        next: { text: 'Para convertir antes el escaneo en texto, usa {page}.', tool: 'ocr' },
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Se convierte en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Un PDF no guarda fórmulas. Un total pasa como número, no como suma.',
      'Los colores, los tipos de letra, las imágenes y los gráficos quedan fuera. Las filas de títulos van en negrita y siguen a la vista.',
      'Si tu PDF se abre con contraseña, el archivo de Excel se abre sin ella.',
      'Un gráfico con cuadrícula puede tomarse por una tabla. Borra su hoja.',
      'Las celdas se comparan con el PDF, pero revisa tú los números importantes.',
    ],
  },
  name: 'PDF a Excel',
  summary: 'Convierte las tablas de un PDF en un archivo de Excel con números.',
  keywords: [
    'pdf a xlsx',
    'convertir pdf a excel',
    'pasar pdf a excel',
    'tabla de pdf a excel',
    'extraer tablas de pdf',
    'hoja de cálculo',
    'xlsx',
  ],
  labels: {
    start: 'Convertir a Excel',
    working: 'Convirtiendo página por página…',
    done: 'Tu archivo de Excel está listo',
    options: {
      what: {
        label: 'Qué pasar',
        choices: {
          tables: 'Tablas',
          rows: 'Páginas enteras',
        },
      },
      sheets: {
        label: 'Hojas',
        choices: {
          each: 'Una por tabla',
          one: 'En una sola hoja',
        },
      },
    },
    says: {
      sheet: 'Página {page}',
      allTables: 'Tablas',
      willTables: 'Cada tabla tendrá su hoja.',
      willOne: 'Las tablas irán en una sola hoja, una debajo de otra.',
      willRows: 'Cada página tendrá su hoja, y cada línea será una fila.',
      looking: 'Buscando tablas',
      tables: 'Aquí se encontraron tablas.',
      found: 'Fuera del archivo de Excel',
      nothing: 'No se encontraron escaneos, campos de formulario ni letras ilegibles.',
      unsure: 'Esto parecía una tabla, pero no se pudo leer como tal.',
      scans: 'El texto dentro de imágenes.',
      forms: 'Los campos de formulario y lo que se escribió en ellos.',
      unreadable: 'Letras que el PDF no nombra. En su lugar salen otros signos.',
      pages: {
        one: 'Página {pages}',
        many: 'Páginas {pages}',
        other: 'Páginas {pages}',
      },
      noTables:
        'No se encontró ninguna tabla. Puedes pasar páginas enteras: cada línea será una fila, dividida en celdas por sus huecos.',
      rowsToo:
        '¿Necesitas lo que hay en esas páginas? Pasa páginas enteras: cada línea será una fila, dividida en celdas por sus huecos.',
      asRows: 'Convertir páginas enteras',
      noTablesTitle: 'No se encontró ninguna tabla',
      noTextTitle: 'No hay texto que pasar',
      onlyScans: 'Estas páginas son imágenes. Todavía no tienen texto que pasar.',
      empty: 'No hay texto en estas páginas.',
      flattenFirst: 'Para conservar las respuestas, hazlas antes parte de la página:',
      sheets: {
        one: 'El archivo tiene {count} hoja.',
        many: 'El archivo tiene {count} hojas.',
        other: 'El archivo tiene {count} hojas.',
      },
      compared: 'Las celdas se compararon con el PDF, página por página.',
      same: 'Ninguna página es distinta.',
      differs: 'Algo en las tablas es distinto al PDF o falta. Compara estas páginas.',
      byFile:
        'Aquí 1.234 podía ser dos cosas, y decidió el resto del archivo. Compara estas páginas.',
      shown: 'La página que ves aquí es de tu PDF.',
    },
    scans: {
      readFirst: 'Para sacar antes el texto de las imágenes, elige allí el archivo otra vez:',
    },
  },
  variants: {},
};
