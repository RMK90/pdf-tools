import type { LocalContent } from '../types.ts';

export const bates: LocalContent = {
  page: {
    title: 'Numeración Bates para PDF online gratis',
    description:
      'Añade numeración Bates a uno o varios PDF a la vez. Los números siguen de un archivo a otro, con tu propio prefijo. Gratis y sin subir nada.',
    h1: 'Añadir numeración Bates a varios PDF',
    intro:
      'Pon a cada página un número propio, como ABC-000123, a lo largo de varios PDF. La lista muestra el primero y el último de cada archivo antes de empezar.',
    howTo: [
      'Añade tus archivos y arrástralos hasta dejarlos en orden.',
      'Pon el texto, el primer número y la cantidad de cifras.',
      'Haz clic en Añadir numeración Bates y descarga.',
    ],
    faq: [
      {
        question: '¿Qué es la numeración Bates?',
        answer:
          'Una numeración seguida para un conjunto de documentos, de modo que “ABC-000123” es una sola página. La usan despachos de abogados, auditores y archivos.',
      },
      {
        question: '¿Cómo continúo una serie anterior?',
        answer:
          'Escribe el número siguiente como primer número, con el mismo texto y la misma cantidad de cifras.',
      },
      {
        question: '¿Recibo un PDF o varios?',
        answer:
          'Tantos como añadiste, uno a uno o en un ZIP. Si quieres uno solo, une antes los archivos.',
      },
      { question: '¿Se suben mis archivos?', answer: 'No. Se numeran en tu dispositivo.' },
    ],
    goodToKnow: [
      'Los números siguen el orden de la lista. Si mueves un archivo, su intervalo cambia al momento.',
      'Tras el 999 con tres cifras viene el 1000. Elige bastantes cifras desde el principio, para que archivos y listas se ordenen bien.',
      'Los números son texto que se puede buscar, así que un editor de PDF puede cambiarlos. Protege los archivos si eso importa.',
      'Texto y número juntos identifican una sola página, así que nunca repitas un intervalo.',
    ],
  },
  name: 'Numeración Bates',
  summary: 'Numera varios PDF en una sola serie.',
  keywords: ['sello bates', 'varios pdf', 'legal', 'expediente', 'foliar', 'serie', 'numerar'],
  labels: {
    start: 'Añadir numeración Bates',
    working: 'Añadiendo la numeración…',
    done: 'Tus PDF están listos',
    options: {
      prefix: { label: 'Texto antes del número' },
      start: { label: 'Primer número' },
      length: { label: 'Cantidad de cifras, con ceros delante' },
      suffix: { label: 'Texto después del número' },
      position: {
        label: 'Posición',
        choices: {
          'bottom-right': 'Abajo a la derecha',
          'bottom-center': 'Abajo en el centro',
          'bottom-left': 'Abajo a la izquierda',
          'top-right': 'Arriba a la derecha',
          'top-center': 'Arriba en el centro',
          'top-left': 'Arriba a la izquierda',
        },
      },
      digits: { label: 'Cifras', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distancia al borde en mm' },
      size: { label: 'Tamaño de letra en puntos' },
      bold: { label: 'Negrita' },
    },
  },
  variants: {},
};
