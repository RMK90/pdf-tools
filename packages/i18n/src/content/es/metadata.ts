import type { LocalContent } from '../types.ts';

export const metadata: LocalContent = {
  page: {
    title: 'Eliminar o editar metadatos de un PDF gratis',
    description:
      'Elimina los metadatos de un PDF antes de compartirlo, o edita su título, autor, asunto y palabras clave. Gratis, sin registro y sin subir nada.',
    h1: 'Editar o eliminar los metadatos de un PDF',
    intro:
      'Un PDF puede revelar quién lo hizo, cuándo y con qué programa. Aquí puedes ver los metadatos de tu PDF, cambiarlos o borrar los que quieras. No se sube nada.',
    howTo: [
      'Edita título, autor, asunto o palabras clave, o elige “Eliminar todo”.',
      'Haz clic en Guardar cambios y descarga.',
    ],
    faq: [
      {
        question: '¿Qué se borra con “Eliminar todo”?',
        answer:
          'Título, autor, asunto, palabras clave, fechas y el programa usado. También los datos de cámara y de edición de páginas e imágenes.',
      },
      {
        question: '¿Qué no se elimina?',
        answer:
          'Lo que está en las páginas: nombres en el texto, firmas, comentarios con su autor, campos, marcadores y adjuntos. Revísalos antes de compartir el archivo.',
        next: {
          text: 'Para ver comentarios, adjuntos y texto oculto, y quitarlos: {page}',
          tool: 'inspect',
        },
      },
      {
        question: '¿Por qué otro programa mostraba otro título?',
        answer:
          'Algunos archivos guardan el título en dos sitios, y cada programa mira uno. Al guardar aquí, solo queda el que ves.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. Se lee y se cambia en tu dispositivo.' },
    ],
    goodToKnow: [
      'Las páginas se ven exactamente igual después.',
      'El nombre del archivo no se limpia: puede contener un nombre o una fecha, así que cámbialo si hace falta.',
      'Una firma digital deja de ser válida, y un archivo PDF/A pierde su etiqueta PDF/A.',
      'Para ocultar nombres impresos en las páginas, usa “Censurar un PDF”.',
      'Deja un campo vacío para quitar solo ese dato.',
    ],
  },
  name: 'Editar metadatos',
  summary: 'Edita título y autor, o elimina todos los metadatos.',
  keywords: [
    'ver metadatos pdf',
    'borrar metadatos pdf',
    'propiedades',
    'autor',
    'título',
    'privacidad',
    'información oculta',
  ],
  labels: {
    start: 'Guardar cambios',
    working: 'Guardando…',
    done: 'Tu PDF está listo',
    options: {
      what: {
        label: 'Qué hacer',
        choices: { edit: 'Editar metadatos', remove: 'Eliminar todo' },
      },
    },
  },
  variants: {},
};
