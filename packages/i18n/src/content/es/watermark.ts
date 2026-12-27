import type { LocalContent } from '../types.ts';

export const watermark: LocalContent = {
  page: {
    title: 'Añadir marca de agua a un PDF gratis - texto o imagen',
    description:
      'Añade una marca de agua a un PDF, con texto o imagen, y mírala antes de guardar. Ajusta tamaño, ángulo y opacidad. Gratis y sin registro.',
    h1: 'Añadir una marca de agua a un PDF',
    intro:
      'Marca un PDF con “Borrador”, “Confidencial”, tu nombre o tu logo. Ajusta la posición, el tamaño, el ángulo y la opacidad, y míralo en la página mientras lo haces.',
    howTo: [
      'Escribe tu texto o elige una imagen.',
      'Ajusta posición, tamaño y opacidad. Selecciona páginas para marcar solo algunas.',
      'Haz clic en Añadir marca de agua y descarga.',
    ],
    faq: [
      {
        question: '¿Alguien puede quitar la marca de agua?',
        answer:
          'Sí, con un editor de PDF. Es un aviso, no una protección. Guarda tu original, porque aquí no se puede quitar después.',
      },
      {
        question: '¿Por qué no veo la marca que puse debajo de la página?',
        answer:
          'La tapan los escaneos y las páginas con fondo de color. Ponla encima de la página, con menos opacidad.',
      },
      {
        question: '¿Qué imagen conviene para un logo?',
        answer:
          'Un PNG con fondo transparente. Si el logo está sobre papel blanco, también se puede quitar ese fondo.',
      },
      { question: '¿Se sube mi archivo?', answer: 'No. La marca se añade en tu dispositivo.' },
    ],
    goodToKnow: [
      'El texto puede llevar tildes, ñ y también letras árabes, griegas o cirílicas.',
      'La marca es texto de verdad. Aparece en las búsquedas y puede salir al copiar el texto.',
      'Para que nadie abra el archivo sin permiso, protégelo además con una contraseña.',
      'Ponla debajo de la página para leer bien el texto, o encima para cubrir también las imágenes.',
      'Las páginas conservan su texto, sus enlaces y su calidad.',
    ],
  },
  name: 'Añadir marca de agua',
  summary: 'Pon un texto o un logo sobre las páginas.',
  keywords: ['marca de agua', 'sello', 'logo', 'borrador', 'confidencial', 'fondo', 'copia'],
  labels: {
    start: 'Añadir marca de agua',
    working: 'Añadiendo la marca…',
    done: 'Tu PDF está listo',
    options: {
      kind: { label: 'Marca de agua', choices: { text: 'Texto', picture: 'Imagen' } },
      text: { label: 'Texto de la marca', starts: ['Borrador', 'Confidencial', 'Copia'] },
      bold: { label: 'Negrita' },
      colour: { label: 'Color' },
      position: {
        label: 'Posición',
        choices: {
          diagonal: 'En diagonal',
          'top-left': 'Arriba a la izquierda',
          'top-center': 'Arriba en el centro',
          'top-right': 'Arriba a la derecha',
          'middle-left': 'En medio a la izquierda',
          'middle-center': 'En el centro',
          'middle-right': 'En medio a la derecha',
          'bottom-left': 'Abajo a la izquierda',
          'bottom-center': 'Abajo en el centro',
          'bottom-right': 'Abajo a la derecha',
        },
      },
      rotation: { label: 'Giro en grados, a la derecha' },
      size: { label: 'Ancho en % de la página' },
      opacity: { label: 'Opacidad en %' },
      layer: {
        label: 'Capa',
        choices: { above: 'Encima de la página', below: 'Debajo de la página' },
      },
    },
  },
  variants: {},
};
