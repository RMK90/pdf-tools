import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF gratis online - de PDF escaneado a texto',
    description:
      'Convierte un PDF escaneado en uno en el que puedes buscar y copiar texto, o extrae el texto de una imagen. Gratis, sin registro y sin subir nada.',
    h1: 'Reconocer el texto de un PDF escaneado',
    intro:
      'Obtén una copia de tu PDF con texto que puedes buscar, seleccionar y copiar. Las páginas se ven igual.',
    howTo: [
      'Elige un PDF escaneado, o imágenes de sus páginas.',
      'La lectura empieza automáticamente.',
      'Descarga el PDF, o copia el texto.',
    ],
    faq: [
      {
        question: '¿Qué no puede leer?',
        answer:
          'Texto escrito a mano, impresos antiguos y malas fotos: oscuras, borrosas o torcidas. El árabe con todas sus vocales se lee peor, y las vocales salen mal a menudo. Revisa siempre nombres y números.',
      },
      {
        question: '¿Puedo pasar de PDF escaneado a PDF editable?',
        answer:
          'No del todo. Cada página sigue siendo una imagen, con un texto invisible encima para buscar y copiar. Para cambiar las palabras, cópialas en un editor de texto.',
        next: { text: 'Para editar el texto en Word, usa {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: '¿Qué idiomas lee?',
        answer:
          'Español, inglés, árabe, portugués, francés, alemán e italiano. Si tus páginas tienen dos de ellos, elige el segundo antes de elegir el archivo.',
      },
      {
        question: '¿Es un OCR PDF sin límite?',
        answer:
          'No hay límite de páginas ni de archivos al día. Cada archivo puede tener hasta 500 MB. Los archivos largos tardan, sobre todo en un teléfono.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Se lee en tu dispositivo. Solo se descargan los datos del idioma, antes de que elijas un archivo.',
      },
    ],
    goodToKnow: [
      'Las páginas que ya tienen texto no cambian.',
      'Varias imágenes forman un solo PDF, con una página para cada una.',
      'Una página girada de lado no se puede leer. Gírala antes con “Girar páginas”.',
      'Puedes parar cuando quieras y conservar las páginas ya leídas.',
      'La firma digital se quita, porque la copia ya no es el archivo firmado.',
    ],
  },
  name: 'OCR PDF',
  summary: 'Añade texto que se puede buscar a un PDF escaneado.',
  keywords: [
    'ocr',
    'ocr pdf sin límite',
    'pdf escaneado a texto',
    'pdf escaneado a pdf editable',
    'imagen a texto',
    'reconocimiento de texto',
    'escáner',
  ],
  labels: {
    start: 'Leer el texto',
    working: 'Leyendo el texto…',
    done: 'Tu PDF con texto',
    options: {},
    says: {
      language: 'Idioma del escaneo: {language} ({size})',
      languageWith:
        'Idioma del escaneo: {language} ({size}), con {helper} ({helperSize}) para números y letras latinas',
      loading: 'Cargando…',
      ready: 'Listo',
      failed: 'Error al descargar.',
      retry: 'Reintentar',
      second: 'Segundo idioma',
      none: 'Ninguno',
      choice: '{language} ({size})',
      hint: 'Solo para escaneos en dos idiomas. Los demás se leen un poco peor con él.',
      digits: 'Las cifras ٠ a ٩ se leen mal a menudo. Revisa cada número.',
      waiting:
        'Los datos del idioma aún se están descargando. Tu archivo se leerá en cuanto lleguen.',
      lost: 'Los datos del idioma no se descargaron, así que tu archivo aún no se ha leído. Revisa tu conexión.',
      firstOnly:
        'Solo se añadió el primer archivo. Puedes elegir varias imágenes juntas, pero solo un PDF cada vez.',
      read: '{done} de {total} páginas leídas',
      stop: 'Parar y conservar estas páginas',
      added: plural(
        'Ya puedes buscar y copiar el texto de {count} página.',
        'Ya puedes buscar y copiar el texto de {count} páginas.',
      ),
      unread: plural(
        'La página {pages} se leyó con dificultad. Puede faltar mucho texto.',
        'Las páginas {pages} se leyeron con dificultad. Puede faltar mucho texto.',
      ),
      hadText: plural(
        'La página {pages} ya tenía texto y no ha cambiado.',
        'Las páginas {pages} ya tenían texto y no han cambiado.',
      ),
      withoutWords: plural(
        'No se encontró texto en la página {pages}.',
        'No se encontró texto en las páginas {pages}.',
      ),
      notReached: plural(
        'La página {pages} no se leyó, porque paraste.',
        'Las páginas {pages} no se leyeron, porque paraste.',
      ),
      givenUp: plural(
        'Leer la página {pages} llevaría demasiado tiempo, así que quedó como estaba. Un escaneo más limpio puede ayudar.',
        'Leer las páginas {pages} llevaría demasiado tiempo, así que quedaron como estaban. Un escaneo más limpio puede ayudar.',
      ),
      check: 'Revisa el texto antes de usarlo, sobre todo nombres y números.',
      save: 'Guardar como TXT',
      hasTextTitle: 'Este archivo ya tiene texto',
      hasText: 'Ya puedes buscar y copiar el texto de todas las páginas: no había nada que leer.',
      noWordsTitle: 'No se encontró texto',
      noWords:
        'No encontramos palabras legibles. No hay copia para descargar, porque no tendría nada nuevo.',
      otherLetters:
        'Puede que las páginas estén en otro idioma. Añádelo como segundo idioma y elige el archivo otra vez. No hay copia para descargar, porque no tendría nada nuevo.',
      turned:
        'Parece que una página está de lado o al revés. Gírala con “Girar páginas” y elige el archivo otra vez. No hay copia para descargar, porque no tendría nada nuevo.',
      addLanguage: 'Añadir un idioma',
      refusedTitle: 'El PDF no pasó la comprobación',
      refused:
        'La copia habría sido distinta de tu archivo, así que no se puede descargar. Tu original no ha cambiado. Aún puedes copiar el texto.',
      refusedAt:
        'La copia no pasó la comprobación en la página {page}, así que no se puede descargar. Tu original no ha cambiado. Aún puedes copiar el texto.',
    },
  },
  variants: {},
};
