import { countChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const pageNumbers: LocalContent = {
  page: {
    title: 'Numerar páginas de un PDF online gratis',
    description:
      'Numera las páginas de un PDF, arriba o abajo, como 1, 1 / 9 o Página 1 de 9. Gratis, sin registro y sin subir tu archivo a ningún sitio.',
    h1: 'Numerar las páginas de un PDF',
    intro:
      'Elige dónde van los números y cómo se ven, y míralos en la página antes de guardar. Puedes saltarte la portada y empezar por cualquier número. No se sube nada.',
    howTo: [
      'Elige la posición y el formato.',
      'Para saltarte la portada, pon 2 en “Primera página numerada”.',
      'Haz clic en Numerar páginas y descarga.',
    ],
    faq: [
      {
        question: '¿Cómo dejo la portada sin número?',
        answer:
          'Pon 2 en “Primera página numerada”. Así la segunda página recibe el primer número.',
      },
      {
        question: '¿Y si las páginas ya tienen números?',
        answer:
          'Los nuevos se añaden encima y los antiguos siguen ahí. Son parte de la página y aquí no se pueden quitar.',
      },
      {
        question: 'Un número tapa mi texto. ¿Qué hago?',
        answer:
          'Llévalo a otra esquina, o usa menos distancia al borde o una letra más pequeña. En la vista previa ves cómo queda.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. Los números se añaden en tu dispositivo.' },
    ],
    goodToKnow: [
      'En “1 / 9”, el total es el último número usado. Una portada sin número no cuenta.',
      '“Página 1 de 9” también está en otros idiomas, y también hay números en escritura árabe (١ ٢ ٣).',
      '¿Quieres numerar varios archivos seguidos? Usa la numeración Bates.',
      'Une u ordena primero y numera al final, para que los números sigan el orden definitivo.',
      'Los números son parte de la página, así que se imprimen y se ven en cualquier visor.',
    ],
  },
  name: 'Numerar páginas',
  summary: 'Pon números a las páginas, en el formato que quieras.',
  keywords: ['número de página', 'numeración', 'paginar', 'foliar', 'contar'],
  labels: {
    start: 'Numerar páginas',
    working: 'Numerando…',
    done: 'Tu PDF está listo',
    options: {
      position: {
        label: 'Posición',
        choices: {
          'top-left': 'Arriba a la izquierda',
          'top-center': 'Arriba en el centro',
          'top-right': 'Arriba a la derecha',
          'bottom-left': 'Abajo a la izquierda',
          'bottom-center': 'Abajo en el centro',
          'bottom-right': 'Abajo a la derecha',
        },
      },
      format: { label: 'Formato', choices: { number: '1', of: '1 / 9', ...countChoices } },
      digits: { label: 'Cifras', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      firstPage: { label: 'Primera página numerada' },
      start: { label: 'Empezar por' },
      margin: { label: 'Distancia al borde en mm' },
      size: { label: 'Tamaño de letra en puntos' },
      bold: { label: 'Negrita' },
    },
  },
  variants: {},
};
