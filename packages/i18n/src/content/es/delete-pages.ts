import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: 'Eliminar páginas de un PDF online gratis y sin registro',
    description:
      'Elimina páginas de un PDF y guarda el resto en un archivo nuevo. Haz clic en las que sobran o escribe sus números. Gratis y sin registro.',
    h1: 'Eliminar páginas de un PDF',
    intro:
      'Haz clic en las páginas que sobran y recibe un PDF nuevo sin ellas. Tu original no cambia y no se sube nada.',
    howTo: [
      'Haz clic en las páginas que quieres eliminar, o escríbelas: 2, 4-6.',
      'Haz clic en Eliminar páginas y descarga.',
    ],
    faq: [
      {
        question: '¿Se pueden recuperar las páginas eliminadas?',
        answer:
          'Del archivo nuevo, no: se quitan, no se ocultan. Tu original las sigue teniendo, así que guárdalo por si las necesitas.',
      },
      {
        question: '¿Cómo quito las páginas en blanco?',
        answer:
          'Haz clic en cada una. No se detectan solas, porque una página que parece vacía puede tener un sello o una nota.',
      },
      {
        question: '¿Cambian los números de página impresos?',
        answer:
          'No. Un número impreso es parte de su página, así que habrá un salto donde quitaste páginas.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Las páginas se quitan en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Los marcadores y enlaces que llevan a una página eliminada se van con ella.',
      'Tiene que quedar al menos una página.',
      'Si el PDF necesita contraseña, el archivo nuevo la conserva. Los límites para imprimir o copiar no pasan a él.',
      'Funciona bien hasta unos 200 MB y 4000 páginas en un PC, o 60 MB en un teléfono.',
    ],
  },
  name: 'Eliminar páginas',
  summary: 'Quita las páginas que no necesitas.',
  keywords: ['quitar páginas', 'borrar páginas', 'suprimir', 'páginas en blanco'],
  labels: {
    start: 'Eliminar páginas',
    working: 'Eliminando páginas…',
    done: 'Tu PDF está listo',
    options: {},
  },
  variants: {},
};
