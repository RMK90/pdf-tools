import { formatOf, photoText } from '../measured/index.ts';
import type { PageContent } from '../types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [jpg, png, webp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('es', format).file,
) as [string, string, string];

const note = `Medido con una foto de prueba de ${photoText('es').megapixels} megapíxeles, guardada en cada formato.`;

const uploaded = {
  question: '¿Se suben mis imágenes?',
  answer: 'No. Se convierten en tu dispositivo.',
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
  return {
    title: `${from} a ${to} online gratis - convertir sin registro`,
    description,
    h1: `Convertir ${from} a ${to}`,
    intro,
    howTo,
    details: {
      heading: `Diferencias entre ${from} y ${to}`,
      note,
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded],
    goodToKnow,
  };
}

export const convertImagePages: Readonly<Record<Pair, PageContent>> = {
  'png-to-jpg': pageOf('PNG', 'JPG', {
    description:
      'Pasa imágenes PNG a JPG, que ocupa mucho menos en fotos y se abre en todas partes. Varias a la vez, gratis, sin registro y sin subir nada.',
    intro:
      'Una foto guardada en PNG ocupa muchas veces más de lo necesario. Guárdala en JPG, una imagen o una carpeta entera de una vez.',
    howTo: [
      'Añade tus imágenes PNG.',
      'Haz clic en Convertir imágenes y descarga cada una o un ZIP.',
    ],
    items: [
      ['Lo que ocupa', `Nuestra foto ocupaba ${png} en PNG y ${jpg} en JPG.`],
      [
        'Zonas transparentes',
        'Se vuelven blancas, así que un logo sin fondo queda dentro de un cuadro blanco.',
      ],
      [
        'Bordes nítidos',
        'Las letras y las líneas finas pueden tener manchas leves. Deja las capturas de pantalla en PNG.',
      ],
    ],
    next: { text: '¿Lo necesitas al revés? {page}', variant: 'jpg-to-png' },
    faq: [
      [
        '¿Por qué mi captura apenas ocupa menos?',
        'PNG ya ocupa poco con grandes zonas de un solo color. JPG ahorra en las fotos, donde cada píxel es algo distinto.',
      ],
      [
        '¿Puedo poner detrás de mi logo un color que no sea blanco?',
        'Aquí no. Pon antes el logo sobre el fondo que quieras en un programa de dibujo y conviértelo después.',
      ],
    ],
    goodToKnow: [
      'El JPG se guarda con calidad alta, y en una foto no se nota la diferencia a tamaño normal.',
      'Casi todos los formularios e imprentas aceptan JPG. PNG, no tantos.',
      'Guarda el PNG si piensas editar la imagen más adelante.',
    ],
  }),
  'jpg-to-png': pageOf('JPG', 'PNG', {
    description:
      'Guarda fotos JPG en PNG para los programas y formularios que no aceptan otra cosa. Muchas a la vez, gratis, sin registro y sin subir nada.',
    intro:
      'Algunos programas, impresoras y juegos piden PNG. Convierte tu JPG sin perder nada más. El fondo no se quita.',
    howTo: ['Añade tus fotos JPG.', 'Haz clic en Convertir imágenes y descarga cada una o un ZIP.'],
    items: [
      ['Lo que ocupa', `Crece: ${jpg} en JPG pasaron a ${png} en PNG.`],
      ['Calidad', 'La misma. PNG conserva cada píxel del JPG, también las manchas que tuviera.'],
      ['Fondo', 'El mismo. PNG admite zonas transparentes, pero convertir una imagen no las crea.'],
    ],
    next: {
      text: '¿Ahora ocupa demasiado? Vuelve atrás con esta página: {page}',
      variant: 'png-to-jpg',
    },
    faq: [
      [
        '¿Se ve mejor un JPG en PNG?',
        'No. Lo que el JPG perdió no vuelve. Pero ya no se pierde nada más al editar el PNG y guardarlo otra vez.',
      ],
      [
        '¿Tendré un fondo transparente?',
        'No, lo blanco sigue blanco. Para eso necesitas un programa que recorte la figura.',
      ],
    ],
    goodToKnow: [
      'Se quitan la ubicación y los datos de la cámara.',
      'Las fotos hechas de lado salen derechas.',
      'Si un formulario solo se queja del tamaño del archivo, comprime el JPG. Pasarlo a PNG no ayuda.',
    ],
  }),
  'webp-to-jpg': pageOf('WebP', 'JPG', {
    description:
      '¿Un WebP de una web que tu programa no abre? Conviértelo aquí a JPG, uno o muchos. Gratis, sin registro, y los archivos se quedan contigo.',
    intro:
      'A las webs les gusta WebP porque ocupa poco, pero muchos programas antiguos, impresoras y formularios lo rechazan. En JPG, la misma imagen se abre casi en cualquier sitio.',
    howTo: [
      'Añade tus archivos WebP.',
      'Haz clic en Convertir imágenes y descarga cada una o un ZIP.',
    ],
    items: [
      ['Lo que ocupa', `Nuestra foto de prueba pasó de ${webp} en WebP a ${jpg} en JPG.`],
      ['Calidad', 'Se guarda otra vez con calidad alta. En una foto no deberías notar nada.'],
      ['Animación', 'Un JPG no se mueve. Recibes el primer fotograma de un WebP animado.'],
    ],
    next: {
      text: 'Para un logo o un dibujo con zonas transparentes: {page}',
      variant: 'webp-to-png',
    },
    faq: [
      [
        '¿Por qué las imágenes que guardo de una web acaban en .webp?',
        'El sitio envía ese formato para que sus páginas carguen antes, y tu navegador guarda lo que recibe. La imagen no tiene nada malo.',
      ],
      [
        '¿Basta con cambiar el nombre a .jpg?',
        'No. Cambia el nombre, pero no el contenido, y algunos programas lo rechazan igual.',
      ],
    ],
    goodToKnow: [
      'Lo transparente se vuelve blanco.',
      'La ubicación y los datos de la cámara, si los hay, se quitan.',
      '¿La quieres en un documento? No hace falta convertirla: un WebP puede ir directo a un PDF.',
    ],
  }),
  'webp-to-png': pageOf('WebP', 'PNG', {
    description:
      'Crea un PNG a partir de un WebP y conserva sus zonas transparentes, para logos, stickers y dibujos. Gratis, sin registro y sin subir nada.',
    intro:
      'PNG es la opción segura para un logo, un sticker o un dibujo: lo transparente sigue transparente y los bordes quedan limpios. No quita el fondo de una foto.',
    howTo: [
      'Añade tus imágenes WebP.',
      'Haz clic en Convertir imágenes y descarga cada una o un ZIP.',
    ],
    items: [
      ['Zonas transparentes', 'Siguen transparentes. Un fondo de color también sigue.'],
      ['Calidad', 'Cada píxel que ves en el WebP está en el PNG.'],
      [
        'Lo que ocupa',
        `Poco con colores planos, mucho con fotos: nuestra foto pasó de ${webp} a ${png}.`,
      ],
    ],
    next: {
      text: 'Para fotos, este formato ocupa mucho menos: {page}',
      variant: 'webp-to-jpg',
    },
    faq: [
      [
        'Mi sticker es animado. ¿Qué pasa con él?',
        'El PNG muestra su primer fotograma y no se mueve.',
      ],
      [
        '¿Puedo editar después el PNG?',
        'Sí, en casi cualquier programa de dibujo, y guardarlo otra vez no resta calidad.',
      ],
    ],
    goodToKnow: [
      'Si el WebP ya tenía manchas por la compresión, también están en el PNG.',
      'Los programas de oficina antiguos abren PNG, pero no WebP.',
      'Para una web, quédate con el WebP. Carga antes.',
      'La ubicación y los datos de la cámara, si los hay, se quitan.',
    ],
  }),
  'jfif-to-jpg': pageOf('JFIF', 'JPG', {
    description:
      'Cambia JFIF a JPG sin perder nada: es el mismo tipo de imagen con otra terminación. Muchos archivos a la vez, gratis y sin subir ninguno.',
    intro:
      'Windows guarda a veces las imágenes de internet con la terminación .jfif, y los formularios las rechazan. Por dentro son JPG normales. Dales la terminación que todos conocen.',
    howTo: [
      'Añade los archivos .jfif.',
      'Haz clic en Convertir imágenes. No hay nada que ajustar.',
    ],
    items: [
      ['Qué cambia', 'Solo el final del nombre.'],
      ['Qué se pierde', 'Nada. No cambia ni un píxel, y el archivo ocupa exactamente lo mismo.'],
      [
        'Qué sigue dentro',
        'Todo, también la ubicación o la fecha si el archivo las tiene. Redimensiona la imagen para quitarlas.',
      ],
    ],
    next: { text: 'Para otros formatos, usa la página principal: {page}' },
    faq: [
      [
        '¿Qué es un archivo JFIF?',
        'JFIF es la forma estándar de guardar un JPG, y prácticamente todos los JPG la siguen. La terminación solo aparece por un ajuste de Windows.',
      ],
      [
        '¿Podría cambiar el nombre yo?',
        'Sí, el resultado es el mismo. Esto ahorra tiempo con muchos archivos, o en un teléfono o un PC del trabajo que no deja cambiar la terminación.',
      ],
    ],
    goodToKnow: [
      'JPG, JPEG, JFIF y JPE son cuatro terminaciones del mismo formato.',
      'Como la imagen no se guarda de nuevo, puedes hacerlo cuantas veces quieras.',
      'Para evitar .jfif al guardar una imagen, escribe tú .jpg al final del nombre.',
    ],
  }),
};
