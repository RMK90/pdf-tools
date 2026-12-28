import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: 'Ver metadatos y datos ocultos de un PDF - online gratis',
    description:
      'Mira qué guarda un PDF que sus páginas no muestran: metadatos, comentarios, texto oculto, adjuntos y scripts. Guarda una copia sin ellos, gratis.',
    h1: 'Ver y quitar los datos ocultos de un PDF',
    intro:
      'Puedes ver los metadatos de un PDF online y gratis, y también sus comentarios, texto oculto, adjuntos y scripts. Después guardas una copia sin ellos.',
    howTo: [
      'Elige un PDF y lee el informe.',
      'Desmarca lo que quieras conservar y haz clic en Guardar copia limpia.',
    ],
    faq: [
      {
        question: '¿Siguen en el archivo las palabras bajo un recuadro negro?',
        answer:
          'Aquí puedes comprobarlo. Si el archivo aún contiene palabras bajo un recuadro o una imagen, el informe las muestra. No encuentra palabras dentro de imágenes ni tapadas solo en parte.',
        next: { text: 'Para tachar palabras y que desaparezcan de verdad: {page}', tool: 'redact' },
      },
      {
        question: '¿Qué no se puede encontrar?',
        answer:
          'Palabras dentro de imágenes, el contenido de los adjuntos, palabras tapadas solo en parte e imágenes bajo un recuadro. El informe dice qué se buscó. Puede haber otras cosas.',
      },
      {
        question: '¿Sirve para saber si un PDF tiene virus?',
        answer:
          'No, esto no es una revisión de virus. Muestra lo que un archivo contiene y puede hacer, como scripts y enlaces, pero no si causan daños. Nada sale de tu dispositivo.',
      },
      {
        question: '¿Cómo quito nombres que todos pueden ver?',
        answer: 'Esta herramienta no toca las palabras visibles.',
        next: { text: 'Para eliminarlas del todo: {page}', tool: 'redact' },
      },
      {
        question: '¿Se sube mi archivo?',
        answer: 'No. Se lee en tu dispositivo, y el informe también se queda ahí.',
      },
    ],
    goodToKnow: [
      'El texto oculto puede ser blanco, estar bajo una forma, fuera de la página o en una capa oculta. Haz clic en las palabras para ver dónde.',
      'Las páginas se ven igual, salvo donde se quitaron comentarios, respuestas o texto pálido. Si algo más fuera a cambiar, no recibes archivo.',
      'Los marcadores y las etiquetas para lectores de pantalla se conservan. Pueden repetir palabras de las páginas.',
      'Los enlaces web, las respuestas de formularios y el texto que permite buscar en escaneos se conservan si no los marcas.',
      'La firma digital siempre se elimina, porque la copia ya no es el archivo firmado.',
    ],
  },
  name: 'Ver datos ocultos',
  summary: 'Mira qué guarda un PDF además de sus páginas, y quítalo.',
  keywords: [
    'ver metadatos pdf online gratis',
    'metadatos',
    'datos ocultos',
    'texto oculto',
    'capas',
    'comentarios',
    'adjuntos',
    'limpiar pdf',
    'inspeccionar',
  ],
  labels: {
    start: 'Guardar copia limpia',
    working: 'Eliminando y comprobando…',
    done: 'Tu copia está lista',
    options: {
      'covered-text': { label: 'Texto bajo un recuadro o una imagen' },
      'hidden-text': { label: 'Texto oculto' },
      'scan-text': { label: 'Texto para buscar en páginas escaneadas' },
      'hidden-layers': { label: 'Capas ocultas' },
      comments: { label: 'Comentarios' },
      properties: { label: 'Propiedades' },
      attachments: { label: 'Adjuntos' },
      scripts: { label: 'Scripts' },
      launch: { label: 'Abrir otros programas' },
      submit: { label: 'Enviar datos del formulario' },
      'web-links': { label: 'Enlaces web' },
      thumbnails: { label: 'Miniaturas' },
      'private-notes': { label: 'Datos dejados por programas' },
      answers: { label: 'Respuestas en campos de formulario' },
      'faint-text': { label: 'Texto muy pálido' },
      'tiny-text': { label: 'Texto muy pequeño' },
    },
  },
  variants: {},
};
