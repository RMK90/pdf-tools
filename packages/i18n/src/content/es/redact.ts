import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'Censurar PDF online gratis - tachar texto para siempre',
    description:
      'Censura textos, nombres e imágenes de un PDF. Lo que queda bajo un recuadro se elimina del archivo, no solo se tapa. Gratis y sin subir nada.',
    h1: 'Censurar un PDF',
    intro:
      'Dibuja recuadros sobre lo que nadie debe leer. Todo lo que hay debajo se elimina, no solo se tapa, y el resultado se comprueba antes de dártelo.',
    howTo: [
      'Dibuja un recuadro sobre lo que quieras eliminar, algo más ancho que las palabras.',
      'Haz clic en Censurar PDF y revisa las páginas y las palabras repetidas.',
      'Descarga el resultado y guarda el original en un lugar privado.',
    ],
    faq: [
      {
        question: '¿De verdad se elimina el texto del PDF?',
        answer:
          'Sí. Para ocultar texto en un PDF, muchos programas solo lo tapan. Aquí se elimina, y si queda algo bajo un recuadro, no se crea ningún archivo.',
      },
      {
        question: '¿Se elimina el mismo nombre en otras páginas?',
        answer:
          'Solo lo que marcas. Después ves dónde más aparecen esas palabras y puedes marcarlas. No se busca en imágenes, ni se encuentran otras formas de escribirlas.',
        next: {
          text: 'Para buscar texto bajo recuadros, comentarios y adjuntos: {page}',
          tool: 'inspect',
        },
      },
      {
        question: '¿Alguien puede adivinar lo que había?',
        answer:
          'A veces. El largo de un recuadro da una pista del largo de la palabra. Dibújalos más anchos, o sobre la línea entera.',
      },
      {
        question: '¿Funciona con escaneos?',
        answer:
          'Sí. Se borra esa parte de la imagen y el texto que se pueda buscar debajo. Busca tú las repeticiones en otras páginas.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. Se censura en tu dispositivo.' },
    ],
    goodToKnow: [
      'Siempre se eliminan también los marcadores, adjuntos, scripts, propiedades y etiquetas para lectores de pantalla, porque pueden contener las mismas palabras. El PDF queda menos accesible.',
      'Las firmas digitales se eliminan. Un campo de formulario que toca un recuadro se elimina entero, en todos los sitios donde aparece su valor.',
      'Tachar un PDF en negro, o testar un PDF, debe quitar el texto: intenta seleccionar lo que hay bajo un recuadro y no podrás.',
      'Si algo no se puede eliminar con seguridad, no se crea el archivo. Convierte las páginas en imágenes, crea un PDF con ellas y censura ese.',
    ],
  },
  name: 'Censurar PDF',
  summary: 'Elimina de forma permanente texto e imágenes de un PDF.',
  keywords: [
    'tachar pdf en negro',
    'ocultar texto pdf',
    'testar pdf',
    'borrar texto',
    'anonimizar',
    'tapar',
    'nombres',
  ],
  labels: {
    start: 'Censurar PDF',
    working: 'Censurando y comprobando…',
    done: 'PDF censurado. Revisa cada página antes de descargarlo.',
    options: {
      colour: { label: 'Color de los recuadros', choices: { black: 'Negro', white: 'Blanco' } },
    },
  },
  variants: {},
};
