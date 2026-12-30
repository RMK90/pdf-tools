import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from '../measured/index.ts';

const names = {
  size: 'Lo que ocupa',
  quality: 'Calidad',
  clear: 'Zonas transparentes',
  when: 'Para qué sirve',
} as const;

const own = (
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names.size, text: size },
      { name: names.quality, text: quality },
      { name: names.clear, text: clear },
      { name: names.when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote = `Medido con una foto de prueba de ${photoText('es').megapixels} megapíxeles, guardada en cada formato.`;
const pageNote = 'Medido con dos páginas A4 de prueba, una de texto y otra escaneada en color.';
const imagesUploaded = {
  question: '¿Se suben mis imágenes?',
  answer: 'No. El PDF se crea en tu dispositivo.',
} as const;
const fileUploaded = {
  question: '¿Se sube mi archivo?',
  answer: 'No. Las imágenes se crean en tu dispositivo.',
} as const;

const photo = {
  jpg: formatOf('es', 'jpg'),
  png: formatOf('es', 'png'),
  webp: formatOf('es', 'webp'),
};
const page = (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
  pagePicture('es', kind, format, dpi);

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', OwnText>> = {
  jpg: own(
    'Convierte JPG a PDF sin perder calidad. Junta varias fotos en un solo archivo, en el orden que quieras. Gratis, sin registro y sin subir nada.',
    'JPG dentro de un PDF',
    photoNote,
    [
      `El PDF ocupa lo mismo que sus imágenes: un JPG de ${photo.jpg.file} dio un PDF de ${photo.jpg.pdf}.`,
      'No se pierde nada. Un PDF puede llevar un JPG tal como lo guardó la cámara.',
      'JPG no tiene. Se volvieron blancas o negras cuando la imagen se guardó en JPG.',
      'Fotos, y papeles que fotografiaste con el teléfono.',
    ],
    {
      text: 'Las capturas y los dibujos tienen bordes más limpios en este formato: {page}',
      variant: 'png',
    },
    [
      {
        question: '¿Cómo hago que un PDF con muchos JPG ocupe poco?',
        answer:
          'Crea primero el PDF con toda la calidad y luego comprímelo al tamaño que elijas. Así todas las imágenes se reducen juntas y se ven parecidas.',
      },
      {
        question: '¿JPEG y JPG son lo mismo?',
        answer:
          'Sí. Los sistemas antiguos solo admitían tres letras al final del nombre, y por eso quedaron las dos formas.',
      },
      imagesUploaded,
    ],
    [
      'Las fotos aparecen derechas, sujetaras como sujetaras el teléfono.',
      'La ubicación, la fecha y los datos de la cámara no se guardan en el PDF.',
      'En el mismo PDF pueden ir JPG, PNG y otros formatos.',
    ],
  ),
  png: own(
    'Convierte PNG a PDF con todos sus píxeles y zonas transparentes, varias imágenes en un archivo y en tu orden. Gratis y sin subir nada.',
    'PNG dentro de un PDF',
    photoNote,
    [
      `Mucho con fotos: la nuestra ocupó ${photo.png.file} en PNG y ${photo.png.pdf} en el PDF, pero ${photo.jpg.file} en JPG. Las capturas y los dibujos sencillos ocupan poco.`,
      'Se conserva cada píxel, así que las líneas finas y las letras quedan limpias.',
      'Siguen transparentes. En una página vacía ves blanco en ese lugar.',
      'Capturas de pantalla, diagramas, logos y firmas con fondo transparente.',
    ],
    { text: 'Para fotos, este formato ocupa mucho menos: {page}', variant: 'jpg' },
    [
      {
        question: 'Mi PDF con imágenes PNG ocupa muchísimo. ¿Qué hago?',
        answer: `Guarda las fotos en JPG y empieza de nuevo: la nuestra necesitó ${photo.jpg.file} en vez de ${photo.png.file}. O comprime el PDF, que lo hace por ti.`,
      },
      {
        question: '¿Se leen bien las capturas de pantalla en el PDF?',
        answer:
          'Sí, igual que en tu pantalla. En las largas, deja el tamaño de página en “Como la imagen”, porque un A4 las encoge.',
      },
      imagesUploaded,
    ],
    [
      'Lo transparente de un logo o una firma sigue transparente dentro del PDF.',
      'Puedes mezclar PNG con JPG, WebP, GIF y BMP en un PDF.',
    ],
  ),
  webp: own(
    'Convierte WebP a PDF, para que las imágenes guardadas de una web se abran en todas partes. Varias en un archivo. Gratis, sin registro y sin subir nada.',
    'WebP dentro de un PDF',
    photoNote,
    [
      `El PDF ocupa más que la imagen: un WebP de ${photo.webp.file} pasó a ser un PDF de ${photo.webp.pdf}, porque un PDF no puede llevar WebP.`,
      'Las fotos se guardan de nuevo como JPG de calidad alta, y no deberías notarlo. Un WebP sin pérdida conserva cada píxel.',
      'Siguen transparentes.',
      'Imágenes de una web, para alguien que necesita un archivo que se abra en cualquier sitio.',
    ],
    {
      text: '¿Tienes la misma imagen en este formato? Úsala, porque entra sin cambios: {page}',
      variant: 'jpg',
    },
    [
      {
        question: '¿Por qué mi imagen es un WebP?',
        answer:
          'Las webs lo usan porque sus páginas cargan antes. Al guardar una imagen obtienes el archivo que usaba la página, y muchos programas no pueden abrirlo.',
      },
      {
        question: '¿Puedo mezclar WebP con otras imágenes en un PDF?',
        answer: 'Sí. Añade juntos WebP, JPG, PNG, GIF y BMP. Cada imagen va en su propia página.',
      },
      imagesUploaded,
    ],
    [
      'De un WebP animado solo se usa el primer fotograma.',
      'Las fotos WebP muy grandes pueden perder algo de resolución en un teléfono.',
      'Para imprimir un WebP, conviértelo antes a PDF. Casi todas las impresoras aceptan un PDF.',
    ],
  ),
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', OwnText>> = {
  jpg: own(
    'Convierte PDF a JPG en alta calidad: una imagen de cada página o solo de las que elijas. Gratis, sin registro, y tu archivo no sale de tu dispositivo.',
    'Tus páginas en JPG',
    pageNote,
    [
      `Una página escaneada a 150 dpi ocupó ${page('scan', 'jpg', 150).size}, frente a ${page('scan', 'png', 150).size} en PNG. Una de texto, ${page('typed', 'jpg', 150).size}, frente a ${page('typed', 'png', 150).size}.`,
      'Alta, pero no exacta. Si amplías mucho, ves marcas leves alrededor de las letras.',
      'Ninguna. Las páginas tienen fondo blanco.',
      'Páginas con fotos, escaneos, y cualquier chat o web que no acepte un PDF.',
    ],
    { text: 'Para páginas de texto y dibujos, compara el otro formato: {page}', variant: 'png' },
    [
      {
        question: '¿Cuánto ocupa una página en JPG?',
        answer: `Nuestra página escaneada, ${page('scan', 'jpg', 72).size} a 72 dpi, ${page('scan', 'jpg', 150).size} a 150 y ${page('scan', 'jpg', 300).size} a 300. A 150 dpi, un A4 tiene ${page('scan', 'jpg', 150).pixels} píxeles.`,
      },
      {
        question: '¿Puedo volver a hacer un PDF con los JPG?',
        answer:
          'Sí, con “Convertir imágenes a PDF”. Las páginas se ven igual, pero su texto ya no se puede seleccionar ni buscar, así que guarda el original.',
      },
      fileUploaded,
    ],
    [
      'Una página da un JPG. Varias vienen en un ZIP, numeradas en orden.',
      'Los enlaces, los campos y el texto que se puede buscar no forman parte de una imagen.',
    ],
  ),
  png: own(
    'Guarda las páginas de un PDF en PNG, con letras y líneas exactas: todas o solo las que elijas. Gratis, sin registro y sin subir tu archivo.',
    'Tus páginas en PNG',
    pageNote,
    [
      `Poco con texto, mucho con escaneos. A 300 dpi, nuestra página de texto ocupó ${page('typed', 'png', 300).size} y la escaneada, ${page('scan', 'png', 300).size}.`,
      'Exacta. Guardar la imagen otra vez no cambia nada.',
      'Ninguna. Las páginas se dibujan sobre blanco, así que parecen papel sobre cualquier fondo.',
      'Texto, tablas, gráficos y planos, e imágenes que quieras seguir editando.',
    ],
    { text: 'Para escaneos y fotos, este ocupa mucho menos: {page}', variant: 'jpg' },
    [
      {
        question: '¿Qué resolución elijo para PNG?',
        answer: `150 dpi para presentaciones y webs (${page('typed', 'png', 150).pixels} píxeles en un A4), y 300 dpi para imprimir o recortar detalles (${page('typed', 'png', 300).pixels} píxeles).`,
      },
      {
        question: '¿Conviene PNG para un escaneo?',
        answer: `Solo si vas a editarlo o a pasarle un reconocimiento de texto. Se ve igual que un JPG, pero una página a 150 dpi ocupa ${page('scan', 'png', 150).size} en vez de ${page('scan', 'jpg', 150).size}.`,
      },
      fileUploaded,
    ],
    [
      'Las letras se dibujan de nuevo con la resolución que eliges, así que quedan nítidas con cualquiera.',
      'Una página da un PNG. Varias vienen en un ZIP.',
    ],
  ),
};
