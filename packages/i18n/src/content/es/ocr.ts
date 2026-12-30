import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF gratis online - de PDF escaneado a texto',
    description:
      'Convierte un PDF escaneado en un PDF con texto que puedes buscar y copiar, o saca el texto de imágenes. Gratis, sin registro y sin subir nada.',
    h1: 'Reconocer el texto de un PDF escaneado',
    intro:
      'Recibes una copia de tu PDF escaneado con texto que puedes buscar, seleccionar y copiar. Las páginas se ven igual. También puedes guardar solo el texto, o pasar una imagen a texto. No se sube nada.',
    howTo: [
      'Elige un PDF escaneado, o imágenes de sus páginas.',
      'Espera. La lectura empieza sola.',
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
          'No del todo. La página sigue siendo una imagen, con un texto invisible encima para buscar y copiar. Para cambiar las palabras, cópialas en un programa de texto.',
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
          'No hay límite de páginas ni de archivos al día. Un archivo puede tener hasta 500 MB. Los archivos largos tardan, sobre todo en un teléfono.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Se lee en tu dispositivo. Solo se carga el idioma, antes de que elijas un archivo.',
      },
    ],
    goodToKnow: [
      'Las páginas que ya tienen texto quedan como están.',
      'Varias imágenes forman un solo PDF, con una página para cada una.',
      'Una página tumbada no se puede leer. Gírala antes con “Girar páginas”.',
      'Puedes parar cuando quieras y conservar las páginas ya leídas.',
      'La firma digital se quita, porque la copia ya no es el archivo firmado.',
    ],
  },
  name: 'PDF con texto (OCR)',
  summary: 'Lee el texto de escaneos para buscarlo y copiarlo.',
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
      failed: 'No se cargó.',
      retry: 'Reintentar',
      second: 'Segundo idioma',
      none: 'Ninguno',
      choice: '{language} ({size})',
      hint: 'Solo para escaneos en dos idiomas. Los demás se leen un poco peor con él.',
      digits: 'Las cifras ٠ a ٩ se leen mal a menudo. Revisa cada número.',
      waiting: 'El idioma aún se está cargando. Tu archivo se leerá en cuanto llegue.',
      lost: 'El idioma no se cargó, así que tu archivo aún no se ha leído. Revisa tu conexión.',
      firstOnly:
        'Solo se tomó el primer archivo. Varias imágenes pueden ir juntas, pero los PDF van uno a uno.',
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
        'La página {pages} ya tenía texto y quedó como estaba.',
        'Las páginas {pages} ya tenían texto y quedaron como estaban.',
      ),
      withoutWords: plural(
        'No se encontró texto en la página {pages}.',
        'No se encontró texto en las páginas {pages}.',
      ),
      notReached: plural(
        'La página {pages} no se leyó, porque paraste.',
        'Las páginas {pages} no se leyeron, porque paraste.',
      ),
      check: 'Revisa el texto antes de usarlo, sobre todo nombres y números.',
      save: 'Guardar como TXT',
      hasTextTitle: 'Este archivo ya tiene texto',
      hasText: 'Todas las páginas tienen texto que puedes buscar y copiar: no había nada que leer.',
      noWordsTitle: 'No se encontró texto',
      noWords:
        'No encontramos palabras que se puedan leer. No hay copia, porque no tendría nada nuevo.',
      otherLetters:
        'Puede que las páginas estén en otro idioma. Añádelo como segundo idioma y elige el archivo otra vez. No hay copia, porque no tendría nada nuevo.',
      turned:
        'Parece que una página está tumbada o al revés. Gírala con “Girar páginas” y elige el archivo otra vez. No hay copia, porque no tendría nada nuevo.',
      addLanguage: 'Añadir un idioma',
      refusedTitle: 'El PDF no pasó la comprobación',
      refused:
        'La copia no habría sido como tu archivo, así que no la recibes. Tu original no cambia. Aún puedes llevarte el texto.',
      refusedAt:
        'La copia falló en la página {page}, así que no la recibes. Tu original no cambia. Aún puedes llevarte el texto.',
    },
  },
  variants: {},
};
