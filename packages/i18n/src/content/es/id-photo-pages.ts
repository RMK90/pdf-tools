import type { PageContent } from '../types.ts';

/** See the English file, and "ID photos" in docs/KEYWORDS.md. */
export const idPhotoPages: Readonly<Record<string, PageContent>> = {
  'id-photo': {
    title: 'Recortar foto carnet online gratis - tamaño DNI y más',
    description:
      'Recorta una foto carnet a la medida de tu DNI, pasaporte o credencial: elige el país y el documento, mueve el marco y guarda. Gratis y sin subirla.',
    h1: 'Recortar una foto tamaño carnet',
    summary: 'Para DNI, pasaporte, visa y formularios, en milímetros o píxeles exactos.',
    intro:
      'Elige tu país y tu documento, o una medida como la foto 3x4 o la foto 4x4. Mueve el marco y la foto se guarda justo en ese tamaño, lista para imprimir o enviar.',
    howTo: [
      'Agrega una foto y elige el país y el documento.',
      'Mueve el marco hasta encuadrar la cabeza y los hombros.',
      'Haz clic en Recortar imagen y descarga.',
    ],
    keywords: [
      'foto carnet medidas',
      'foto tamaño infantil medidas',
      'foto 4x4',
      'foto 3x4',
      'foto tamaño pasaporte',
      'foto dni',
    ],
    details: {
      heading: 'Foto carnet: medidas que pide cada país',
      note: 'Leídas en documentos de cada autoridad en diciembre de 2026. En “Medidas por país”, sobre la herramienta, están los demás países y regiones.',
      items: [
        {
          name: 'España, DNI',
          text: 'La norma dice 32 por 26 milímetros, o sea 26 mm de ancho y 32 de alto, en color y con fondo blanco y liso. Es más pequeña que la de otros países.',
        },
        {
          name: 'Medidas de la foto tamaño infantil en México',
          text: '2,5 × 3 cm, según una hoja consular. La foto tamaño pasaporte mide 3,5 × 4,5 cm en la misma hoja. Los nombres cambian de una institución a otra.',
        },
        {
          name: 'Argentina y Colombia',
          text: 'Se habla de foto 4x4 y foto 3x4 por costumbre, y son 4 × 4 cm y 3 × 4 cm. Cada oficina puede pedir otra, así que pregunta antes.',
        },
      ],
      next: {
        text: '¿Es para viajar a Estados Unidos? Mira {page}.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: '¿La foto carnet y la de pasaporte son iguales?',
        answer:
          'Depende del país. En España las dos miden 26 × 32 mm. En casi todos los demás, la de pasaporte mide 35 × 45 mm. La oficina decide: confírmalo antes.',
      },
      {
        question: '¿Puedo poner el fondo blanco o celeste?',
        answer:
          'No, el fondo se queda como está. Ponte delante de una pared lisa y clara, con luz de día de frente.',
      },
      {
        question: '¿Se pueden hacer los óvalos de título o diploma?',
        answer:
          'No. Son fotos ovaladas en blanco y negro que hace un estudio. Aquí se recortan rectángulos y cuadrados.',
      },
      {
        question: '¿Cómo imprimo varias fotos en una hoja?',
        answer:
          'Abre “Hoja para imprimir” debajo del resultado y elige 10 × 15 cm o A4. Imprime al 100 % para que cada foto conserve su medida.',
      },
      {
        question: '¿Mi foto se sube a internet?',
        answer: 'No. El navegador la recorta y no sale de tu dispositivo.',
      },
    ],
    goodToKnow: [
      'Cuando una autoridad fija el tamaño de la cabeza, ves dos líneas de guía. La herramienta no mira la cara.',
      'En “Más opciones” puedes poner los números de tu formulario, límites de peso o recortar una firma.',
      'Recibes un JPG sin los datos de ubicación ni de la cámara.',
    ],
  },
  'us-visa': {
    title: 'Foto visa americana 5x5 cm - recortar gratis online',
    description:
      'Tamaño de la foto para la visa americana: 2 × 2 pulgadas o 600 × 600 píxeles. Recorta la tuya con líneas para la cabeza y menos de 240 KB, gratis.',
    h1: 'Recortar una foto para la visa americana',
    intro:
      'Tu foto para visa de USA, de 5x5 cm como se suele decir, sale aquí en 2 × 2 pulgadas exactas para papel o en 600 × 600 píxeles para el formulario DS-160.',
    howTo: [
      'Agrega una foto con fondo blanco.',
      'Pon la cabeza entre las dos líneas.',
      'Haz clic en Recortar imagen y guarda el JPG.',
    ],
    keywords: [
      'tamaño foto visa americana',
      'foto para visa usa',
      'requisitos foto visa americana',
      'ds-160',
    ],
    details: {
      heading: 'Requisitos de la foto en números',
      note: 'De las páginas de fotos del Departamento de Estado y las instrucciones de USCIS, diciembre de 2026.',
      items: [
        {
          name: 'Tamaño de la foto de visa americana en papel',
          text: '51 × 51 mm. Del mentón a la parte superior de la cabeza hay de 25 a 35 mm. El fondo es blanco o casi blanco.',
        },
        {
          name: 'Para el DS-160',
          text: 'Un JPG cuadrado de 600 × 600 a 1200 × 1200 píxeles y de 240 KB como máximo. La cabeza ocupa del 50 al 69 % de la altura.',
        },
        {
          name: 'Para la green card',
          text: 'El formulario I-485 pide dos fotos iguales a color de 2 × 2 pulgadas, en papel fino y brillante, sin retoques.',
        },
      ],
      next: {
        text: 'Para el DNI, el pasaporte u otro país, mira {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: '¿La embajada recibe una foto hecha por mí?',
        answer:
          'La embajada o el consulado decide sobre cada foto. Esta página solo ajusta la medida, los píxeles y el peso. No juzga ni la cara ni el fondo.',
      },
      {
        question: '¿Es lo mismo 5x5 cm que 2 × 2 pulgadas?',
        answer:
          'Casi. Dos pulgadas son 51 mm, un poco más que 5 cm. La herramienta recorta a las pulgadas.',
      },
      {
        question: '¿Qué hago si el formulario no recibe mi archivo?',
        answer:
          'Elige “Visa, trámite en línea” en la lista de documentos. Así la foto se guarda en 600 × 600 píxeles y con 240 KB como máximo.',
      },
      {
        question: '¿Se sube la foto de mi visa?',
        answer: 'No. Todo ocurre en tu navegador y la foto se queda contigo.',
      },
    ],
    goodToKnow: [
      'Si la foto tiene menos de 600 píxeles, hay que agrandarla y se ve borrosa. Usa el original de la cámara.',
      'Apaga el filtro de belleza del teléfono antes de tomarla.',
      'Para llevarla en papel, “Hoja para imprimir” debajo del resultado pone seis en una copia de 4 × 6 pulgadas. Imprímela al 100 % y sin bordes.',
    ],
  },
};
