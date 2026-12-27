import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'Dividir PDF online gratis - separar páginas en archivos',
    description:
      'Divide un PDF en varios archivos o en páginas sueltas: haz clic entre dos páginas para cortar, o fija un tamaño máximo. Gratis y sin registro.',
    h1: 'Dividir un PDF',
    intro:
      'Aquí puedes separar un PDF en dos, en varios archivos o por páginas. Haz clic entre dos páginas para cortar ahí, o divide cada pocas páginas, por tamaño o por marcadores. No se sube nada.',
    howTo: [
      'Haz clic entre dos páginas para cortar, o elige otra forma de dividir.',
      'Haz clic en “Descartar” junto a los archivos que no necesites.',
      'Haz clic en Dividir PDF y descarga los archivos o un ZIP.',
    ],
    faq: [
      {
        question: '¿Cómo divido un PDF para enviarlo por correo?',
        answer:
          'Elige “Por tamaño de archivo” y escribe un máximo, como 10 MB. Cada archivo recibe todas las páginas que caben, en orden.',
      },
      {
        question: '¿Puedo juntar páginas sueltas en un archivo?',
        answer:
          'Sí. Elige “Elegir las páginas de cada archivo” y haz clic en ellas, o escríbelas: 1-3, 8. Ahí también puedes cambiar el orden de los archivos.',
      },
      {
        question: '¿Puedo dividirlo por capítulos?',
        answer:
          'Sí, si el PDF tiene marcadores. “Por marcadores” corta en cada uno del primer nivel, y después puedes añadir o quitar cortes.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Se divide en tu dispositivo, y sigue funcionando sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Se quitan los enlaces y marcadores a páginas que acaban en otro archivo. Los comentarios y los campos se quedan con su página.',
      'Al elegir las páginas de cada archivo, Mayús y clic añade un intervalo; Ctrl y clic (Cmd en un Mac) empieza un archivo nuevo.',
      'Una página que supera tu límite va en un archivo propio. Si ocupa demasiado, comprime antes el PDF.',
      'Si el PDF necesita contraseña, cada archivo nuevo la conserva.',
      'Funciona bien hasta unos 200 MB y 4000 páginas en un PC, o 60 MB en un teléfono.',
    ],
  },
  name: 'Dividir PDF',
  summary: 'Corta un PDF en varios archivos o en páginas sueltas.',
  keywords: [
    'separar',
    'cortar',
    'partir',
    'trocear',
    'varios archivos',
    'separar pdf por páginas',
    'separar pdf en dos',
    'capítulos',
    'por tamaño',
  ],
  labels: {
    start: 'Dividir PDF',
    working: 'Dividiendo…',
    done: 'Tus PDF están listos',
    options: {},
  },
  variants: {},
};
