import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'Reparar PDF dañado online gratis - PDF corrupto',
    description:
      'Repara un PDF dañado o que no se abre, y mira qué páginas se recuperaron. Gratis, sin registro y en tu navegador, sin subir el archivo.',
    h1: 'Reparar un PDF',
    intro:
      'Cuando un PDF no se abre, muchas veces parte de él sigue ahí. Aquí se buscan sus páginas, se pasan a un archivo nuevo y ves qué falta. No se sube nada.',
    howTo: [
      'Haz clic en Reparar PDF.',
      'Mira qué páginas volvieron y si alguna está vacía.',
      'Descarga el archivo nuevo y guarda de momento el dañado.',
    ],
    faq: [
      {
        question: '¿Qué daños se pueden arreglar?',
        answer:
          'Los de estructura: falta el índice de páginas, se perdió el principio o sobran datos delante. Para reparar un PDF corrupto así, se reconstruye con las páginas que aparecen.',
      },
      {
        question: '¿Por qué no se recuperó nada?',
        answer:
          'Quizá la descarga se cortó. Muchos PDF guardan la lista de páginas al final, y sin ella ningún programa puede ayudar. Descarga el archivo otra vez.',
      },
      {
        question: 'Mi PDF no se abre. ¿Está dañado?',
        answer:
          'No siempre. Puede pedir una contraseña o ser otro tipo de archivo llamado .pdf. Aquí ves cuál es el caso. Si no hay daños, prueba con otro programa.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer: 'No. Se repara en tu dispositivo, y tu original no cambia.',
      },
    ],
    goodToKnow: [
      'Las páginas vacías y las que tienen imágenes ilegibles se indican por su número.',
      'No todos los daños se detectan, como una línea que falta o un color cambiado. Revisa las páginas antes de confiar en el archivo.',
      'Un archivo reparado conserva su contraseña. Si se perdieron los datos del cifrado, no sirve ni la contraseña correcta.',
    ],
  },
  name: 'Reparar PDF',
  summary: 'Recupera páginas de un PDF dañado.',
  keywords: ['arreglar', 'corrupto', 'dañado', 'roto', 'no se abre', 'recuperar', 'error'],
  labels: {
    start: 'Reparar PDF',
    working: 'Reparando…',
    done: 'Tu PDF está revisado',
    options: {},
  },
  variants: {},
};
