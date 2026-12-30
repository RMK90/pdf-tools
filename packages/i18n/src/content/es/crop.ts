import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'Recortar PDF online gratis - quitar márgenes de página',
    description:
      'Recorta las páginas de un PDF con un recuadro, con márgenes exactos o según su contenido. Lo recortado se oculta, no se elimina. Gratis.',
    h1: 'Recortar un PDF',
    intro:
      'Dibuja un recuadro alrededor de la parte que necesitas, o ajusta cada página a su contenido. El resto se oculta, no se elimina del archivo.',
    howTo: [
      'Dibuja un recuadro o elige “Ajustar al contenido”.',
      'Da a una página su propio recuadro con “Solo esta página”.',
      'Haz clic en Recortar PDF y descarga.',
    ],
    faq: [
      {
        question: '¿Se elimina la parte recortada?',
        answer:
          'No, se oculta y sigue en el archivo. Cualquiera con un editor de PDF puede recuperarla, así que no recortes para esconder datos privados.',
      },
      {
        question: '¿Cómo elimino de forma permanente la parte oculta?',
        answer:
          'Convierte el PDF recortado en imágenes y crea con ellas un PDF nuevo. Su texto ya no se podrá seleccionar.',
        next: {
          text: 'Para eliminar datos privados del propio archivo, usa: {page}',
          tool: 'redact',
        },
      },
      {
        question: '¿Por qué no se ajusta mi escaneo?',
        answer:
          'Los bordes oscuros y las motas cuentan como contenido. Dibuja un recuadro o escribe márgenes exactos.',
      },
      {
        question: '¿Cómo guardo solo algunas páginas de un PDF?',
        answer:
          'Usa “Extraer páginas de un PDF”. Recortar solo cambia cuánto se ve de cada página.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. Se recorta en tu dispositivo.' },
    ],
    goodToKnow: [
      'El recuadro se adapta a cada página, así que uno sirve para tamaños distintos. Los márgenes exactos son iguales en todas.',
      'Al ajustar al contenido, cada página queda con su propio tamaño. Las vacías no cambian.',
    ],
  },
  name: 'Recortar páginas',
  summary: 'Recorta los márgenes de las páginas de un PDF.',
  keywords: ['cortar márgenes', 'quitar márgenes', 'bordes', 'espacio en blanco', 'recorte'],
  labels: {
    start: 'Recortar PDF',
    working: 'Recortando…',
    done: 'Tu PDF está listo. Lo recortado se oculta, no se elimina.',
    options: {
      top: { label: 'Arriba en mm' },
      right: { label: 'Derecha en mm' },
      bottom: { label: 'Abajo en mm' },
      left: { label: 'Izquierda en mm' },
      space: { label: 'Espacio alrededor del contenido en mm' },
    },
  },
  variants: {},
};
