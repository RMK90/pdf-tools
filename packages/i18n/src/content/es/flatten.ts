import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'Aplanar PDF online gratis - fijar los campos del formulario',
    description:
      'Aplana un PDF para que los campos de formulario y los comentarios queden fijos en la página. Gratis, sin registro y sin subir tu archivo.',
    h1: 'Aplanar un PDF',
    intro:
      'Fija en la página los campos de formulario, los comentarios y los dibujos. El PDF se ve y se imprime igual en todas partes. No se sube nada.',
    howTo: [
      'Elige campos de formulario, comentarios o ambos.',
      'Haz clic en Aplanar PDF y descarga.',
    ],
    faq: [
      {
        question: '¿Qué significa aplanar un PDF y para qué sirve?',
        answer:
          'Los campos, comentarios y sellos están encima de la página. Aplanar los dibuja en ella: se ven igual, pero ya no se rellenan, mueven ni borran con un clic.',
      },
      {
        question: '¿Se puede deshacer?',
        answer:
          'No. Guarda tu original por si más adelante quieres cambiar el formulario o los comentarios.',
      },
      {
        question: '¿Impide que alguien edite el PDF?',
        answer:
          'En realidad no. Evita cambios por descuido, pero un editor de PDF aún puede cambiar la página.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. Se aplana en tu dispositivo.' },
    ],
    goodToKnow: [
      'Se pierde el texto de las notas cerradas y solo queda su icono. Los resaltados, dibujos, sellos y cuadros de texto quedan como los ves.',
      'Siguen los enlaces, los marcadores y el texto que se puede seleccionar. Las páginas no se convierten en imágenes.',
      'Algunas impresoras y visores antiguos omiten las respuestas de un formulario. Aplanarlo lo evita.',
      'Una firma digital deja de ser válida, porque el archivo cambia. Aplana primero y firma después.',
      'Para ocultar información de verdad, censura el PDF. Aplanar no elimina lo que hay debajo.',
    ],
  },
  name: 'Aplanar PDF',
  summary: 'Fija los campos de formulario y los comentarios.',
  keywords: [
    'acoplar',
    'fijar campos',
    'comentarios',
    'anotaciones',
    'imprimir',
    'qué significa aplanar un pdf',
    'para qué sirve',
  ],
  labels: {
    start: 'Aplanar PDF',
    working: 'Aplanando…',
    done: 'Tu PDF está listo',
    options: {
      what: {
        label: 'Qué aplanar',
        choices: {
          both: 'Campos y comentarios',
          forms: 'Solo campos de formulario',
          comments: 'Solo comentarios y dibujos',
        },
      },
    },
  },
  variants: {},
};
