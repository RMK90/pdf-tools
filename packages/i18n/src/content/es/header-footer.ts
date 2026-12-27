import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Añadir encabezado y pie de página a un PDF gratis',
    description:
      'Añade un encabezado y un pie de página a un PDF, con número de página, fecha o tu propio texto. Gratis, sin registro y sin subir nada.',
    h1: 'Añadir encabezado y pie de página a un PDF',
    intro:
      'Escribe un título, un nombre o una nota sobre la propia página, en seis sitios posibles. El número de página y la fecha de hoy están a un clic. No se sube nada.',
    howTo: [
      'Haz clic arriba o abajo en la página y escribe.',
      'Añade el número de página o la fecha con los botones.',
      'Haz clic en Añadir encabezado y pie y descarga.',
    ],
    faq: [
      {
        question: '¿Cómo pongo “Página 3 de 12”?',
        answer:
          'Haz clic en un sitio y luego en “Página X de Y”. Verás {page} y {pages}, que en cada página serán el número correcto. Puedes cambiar las palabras de alrededor.',
      },
      {
        question: '¿En qué idioma sale la fecha?',
        answer:
          'En español, o en el que elijas en “Idioma de la fecha y del total de páginas”. También puedes escribir la fecha a mano.',
      },
      {
        question: '¿Puedo poner un encabezado a un PDF que ya tiene uno?',
        answer:
          'Sí. El antiguo sigue ahí y el tuyo se añade encima. Cambia la distancia al borde si se tapan.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. El texto se añade en tu dispositivo.' },
    ],
    goodToKnow: [
      'Un texto largo sigue en la misma línea y puede chocar con el de al lado. Se ve en la vista previa.',
      'Si el documento va de derecha a izquierda, los dos lados se intercambian.',
      'El texto va en todas las páginas. Para dejar fuera la portada, sepárala antes y únela al final.',
    ],
  },
  name: 'Encabezado y pie',
  summary: 'Pon un título, el número de página o la fecha en cada página.',
  keywords: ['poner encabezado pdf', 'cabecera', 'pie de página', 'fecha', 'título', 'membrete'],
  labels: {
    start: 'Añadir encabezado y pie',
    working: 'Añadiendo encabezado y pie…',
    done: 'Tu PDF está listo',
    options: {
      direction: {
        label: 'Sentido del documento',
        choices: { ltr: 'De izquierda a derecha', rtl: 'De derecha a izquierda' },
      },
      language: { label: 'Idioma de la fecha y del total de páginas', choices: languageChoices },
      headerStart: { label: 'Encabezado, inicio' },
      headerCenter: { label: 'Encabezado, centro' },
      headerEnd: { label: 'Encabezado, final' },
      footerStart: { label: 'Pie, inicio' },
      footerCenter: { label: 'Pie, centro' },
      footerEnd: { label: 'Pie, final' },
      digits: { label: 'Cifras', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distancia al borde en mm' },
      size: { label: 'Tamaño de letra en puntos' },
      bold: { label: 'Negrita' },
    },
  },
  variants: {},
};
