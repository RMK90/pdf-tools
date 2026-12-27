import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'Comparar PDF online gratis - encontrar las diferencias',
    description:
      'Compara dos PDF lado a lado y mira sus diferencias en palabras, dibujos y páginas. Gratis, sin registro, y los dos se quedan en tu dispositivo.',
    h1: 'Comparar dos PDF',
    intro:
      'Mira qué cambió entre dos versiones de un contrato, un informe o un plano. Los cambios se marcan en las dos páginas, y una lista te lleva de uno a otro.',
    howTo: [
      'Añade primero la versión anterior y luego la nueva.',
      'Haz clic en Comparar PDF.',
      'Recorre los cambios con las flechas o con la lista.',
    ],
    faq: [
      {
        question: '¿Qué cuenta como diferencia?',
        answer:
          'Palabras cambiadas, añadidas o eliminadas, páginas nuevas o que faltan, otro tamaño de página y todo lo que se vea distinto. Una palabra que solo pasó a la línea siguiente no cuenta.',
      },
      {
        question: '¿Puedo comparar PDF escaneados?',
        answer:
          'Solo por su aspecto, porque un escaneo no contiene palabras. Dos escaneos de la misma hoja siempre varían un poco, así que verás muchas marcas falsas.',
      },
      {
        question: '¿Por qué hay tantas marcas si el texto es igual?',
        answer:
          'Las tablas y las imágenes que bajaron en la página se ven distintas en ese lugar. Busca en la lista las entradas que citan palabras.',
      },
      { question: '¿Se suben mis archivos?', answer: 'No. Se comparan en tu dispositivo.' },
    ],
    goodToKnow: [
      'Úsalo para saber qué leer, no para dejar de leer. El texto de las imágenes y las notas ocultas no se comparan como palabras.',
      'Una página que cambió de sitio aparece como eliminada en uno y nueva en otro, o como cambiada.',
      'Las letras poco comunes pueden causar diferencias falsas.',
    ],
  },
  name: 'Comparar PDF',
  summary: 'Mira qué cambió entre dos versiones.',
  keywords: ['diferencias', 'versiones', 'cambios', 'cotejar', 'lado a lado', 'dos pdf'],
  labels: { start: 'Comparar PDF', working: 'Comparando…', done: 'Diferencias', options: {} },
  variants: {},
};
