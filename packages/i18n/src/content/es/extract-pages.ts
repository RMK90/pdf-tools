import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: 'Extraer páginas de un PDF online gratis',
    description:
      'Extrae páginas de un PDF y guárdalas en un PDF nuevo, o cada una en su propio archivo. Gratis, sin registro y sin subir tu archivo.',
    h1: 'Extraer páginas de un PDF',
    intro:
      'Guarda las páginas que necesitas en un PDF nuevo, o cada una en su propio archivo. Tu original no cambia.',
    howTo: [
      'Haz clic en las páginas que quieres, o escríbelas: 1-3, 5.',
      'Activa “Un archivo por página” si las quieres separadas.',
      'Haz clic en Extraer páginas y descarga.',
    ],
    faq: [
      {
        question: '¿Puedo guardar cada página en un archivo?',
        answer:
          'Sí. Selecciona las páginas, o Todas, y activa “Un archivo por página”. Descárgalas una a una o en un ZIP, con el número de página en cada nombre.',
      },
      {
        question: '¿Pierden calidad las páginas?',
        answer:
          'No. Se copian tal cual: el texto se puede seleccionar, y las imágenes y el tamaño de página son los mismos.',
      },
      {
        question: '¿Cómo me quedo con todo menos unas páginas?',
        answer: 'Usa “Eliminar páginas de un PDF”. Guarda el archivo sin las páginas que marques.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Las páginas se copian en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Las páginas mantienen su orden original. Para cambiarlo, ordena después el archivo nuevo.',
      'Se conservan los comentarios, los campos y los enlaces y marcadores entre las páginas extraídas. El título y el autor, no.',
      'Si el PDF necesita contraseña, el archivo nuevo la conserva. Los límites para imprimir o copiar no se conservan.',
      'Funciona bien hasta unos 200 MB y 4000 páginas en un PC, o 60 MB en un teléfono.',
    ],
  },
  name: 'Extraer páginas',
  summary: 'Guarda las páginas que elijas en un PDF nuevo.',
  keywords: [
    'sacar páginas',
    'separar páginas',
    'guardar páginas',
    'seleccionar páginas',
    'copiar páginas',
  ],
  labels: {
    start: 'Extraer páginas',
    working: 'Extrayendo…',
    done: 'Tus páginas están listas',
    options: { separate: { label: 'Un archivo por página' } },
  },
  variants: {},
};
