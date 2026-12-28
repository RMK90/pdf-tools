import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'Censurar PDF online gratis - tachar texto para siempre',
    description:
      'Censura textos, nombres e imágenes de un PDF. Lo que queda bajo un recuadro se elimina del archivo, no solo se tapa. Gratis y sin subir nada.',
    h1: 'Censurar un PDF',
    intro:
      'Dibuja recuadros sobre lo que nadie debe leer. Todo lo que hay debajo se elimina para siempre, no solo se oculta, y el resultado se comprueba antes de dártelo.',
    howTo: [
      'Dibuja un recuadro sobre todo lo que sobra, algo más ancho que las palabras.',
      'Haz clic en Censurar PDF y revisa las páginas y las palabras repetidas.',
      'Descarga el resultado y guarda el original en un lugar privado.',
    ],
    faq: [
      {
        question: '¿De verdad desaparece el texto?',
        answer:
          'Sí. Para ocultar texto en un PDF, muchos programas solo lo tapan. Aquí se elimina, y si queda algo bajo un recuadro, no recibes ningún archivo.',
      },
      {
        question: '¿Se elimina el mismo nombre en otras páginas?',
        answer:
          'Solo lo que marcas. Después ves dónde más aparecen esas palabras y puedes marcarlas. No se busca en imágenes, ni se encuentran otras formas de escribirlas.',
        next: {
          text: 'Para encontrar comentarios, adjuntos y texto que no se ve: {page}',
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
      'Siempre se eliminan de todo el archivo los marcadores, adjuntos, scripts, propiedades y etiquetas para lectores de pantalla, donde también puede haber palabras. Queda menos accesible.',
      'Las firmas digitales se eliminan. Un campo de formulario que toca un recuadro desaparece entero, en todos los sitios donde aparece su valor.',
      'Tachar un PDF en negro, o testar un PDF, debe quitar el texto: intenta seleccionar lo que hay bajo un recuadro y no saldrá nada.',
      'Si algo no se puede eliminar con seguridad, no recibes archivo. Convierte las páginas en imágenes, crea un PDF con ellas y censura ese.',
    ],
  },
  name: 'Censurar PDF',
  summary: 'Elimina texto e imágenes para siempre, no solo los tapa.',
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
