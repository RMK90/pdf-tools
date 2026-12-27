import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from '../measured/index.ts';
import type { Details } from '../types.ts';

type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const photo = photoText('es');
const note = `Medido con dos fotos de prueba de ${photo.megapixels} megapíxeles (${photo.pixels}). La calidad de un JPG va de 1 a 100.`;

const uploaded = {
  question: '¿Se sube mi imagen?',
  answer: 'No. Se redimensiona en tu dispositivo.',
};

const textOf = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Qué queda de una foto del teléfono en ${size}`,
    note,
    items: [
      { name: 'Una foto con mucho detalle', text: busy },
      { name: 'Una tranquila, como un retrato', text: calm },
      { name: 'Para qué sirve', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploaded],
  goodToKnow,
});

function at20kb(): OwnText {
  const at = picturesAt('es', '20kb');
  return textOf(
    '20 KB',
    'Comprime imágenes a 20 KB o menos, para una firma o una foto pequeña en un formulario. Recibes la mejor calidad que cabe. Gratis y sin registro.',
    [
      `Se redujo a ${at.pixels('busy')} píxeles con calidad ${at.quality('busy')}, más o menos una décima parte del ancho original.`,
      `Con menos detalle hubo sitio para ${at.pixels('calm')} píxeles con calidad ${at.quality('calm')}.`,
      'Una foto pequeña junto a un nombre, o una firma. Las caras se reconocen, pero lo escrito en la foto no se lee.',
    ],
    { text: 'Si el formulario lo permite, usa más del doble: {page}', variant: '50kb' },
    [
      [
        '¿Por qué mi imagen se ve a cuadros con 20 KB?',
        'Muy pocos bytes tienen que cubrir toda la imagen. Recorta antes la cara o la firma, y todos irán a la parte que importa.',
      ],
      [
        '¿Puedo enviar la foto de un documento en 20 KB?',
        'Una que se pueda leer, no. Sirve una sola línea, como una firma o un número, si la recortas bien ajustada.',
      ],
    ],
    'Una pared lisa detrás de la persona ayuda: ocupa poco y deja más para la cara.',
    'Fotografía la firma con buena luz, con tinta oscura sobre papel blanco.',
    'En un monitor grande, una imagen así solo llena una esquina.',
  );
}

function at50kb(): OwnText {
  const at = picturesAt('es', '50kb');
  return textOf(
    '50 KB',
    'Reduce una foto a 50 KB o menos, para el retrato de un formulario o de un perfil. La imagen se comprime solo lo necesario. Gratis y sin subir nada.',
    [
      `Conservó ${at.pixels('busy')} píxeles con calidad ${at.quality('busy')}: se reconoce, pero sin textura fina.`,
      `Conservó ${at.pixels('calm')} píxeles con calidad ${at.quality('calm')}, más o menos una quinta parte del ancho original.`,
      'Un retrato en un formulario o un perfil, más o menos del tamaño de un sello o una tarjeta. Al ampliarlo se ve borroso.',
    ],
    {
      text: 'Para una foto que alguien va a abrir y mirar, sube un paso: {page}',
      variant: '100kb',
    },
    [
      [
        'Me piden 50 KB y también unos píxeles exactos. ¿Pongo las dos cosas?',
        `Sí. Con menos píxeles que ${at.pixels('busy')} incluso se ve mejor, porque a cada uno le tocan más bytes. Si pides muchos más, puedes recibir menos de los que escribiste.`,
      ],
      [
        '¿JPG o PNG para 50 KB?',
        'JPG para cualquier foto. Un PNG solo se reduce perdiendo píxeles, y quedarían muy pocos. Usa PNG para un logo sencillo.',
      ],
    ],
    'Las letras pequeñas, como el nombre en una credencial, se pierden con este tamaño.',
    'Recorta antes la foto a cabeza y hombros, y la cara conserva más detalle.',
  );
}

function at100kb(): OwnText {
  const at = picturesAt('es', '100kb');
  return textOf(
    '100 KB',
    'Comprime una imagen a 100 KB o menos, para una solicitud o un mensaje. Las caras suelen quedar claras, y comparas antes de guardar. Gratis.',
    [
      `Bajó a ${at.pixels('busy')} píxeles con calidad ${at.quality('busy')}, menos de una cuarta parte del ancho original.`,
      `Bajó a ${at.pixels('calm')} píxeles con calidad ${at.quality('calm')}, más grande y más limpia.`,
      'Retratos para solicitudes, imágenes en un mensaje o pequeñas en una web. Se lee un cartel con letras grandes, pero no una página de texto.',
    ],
    {
      text: 'Para que se lea una página fotografiada, usa el tamaño siguiente: {page}',
      variant: '200kb',
    },
    [
      [
        '¿Por qué dos fotos acaban con píxeles distintos?',
        `El detalle ocupa espacio. Un dibujo fino cambia de un píxel a otro y una zona lisa no. Por eso la foto tranquila conservó ${at.pixels('calm')} píxeles y la otra, ${at.pixels('busy')}.`,
      ],
      [
        '¿Es mejor una imagen pequeña y nítida que una grande y borrosa?',
        'Para caras, normalmente sí. Escribe una medida menor en píxeles junto al límite de 100 KB y la imagen sale más nítida.',
      ],
    ],
    'Primero baja la calidad. Solo se quitan píxeles cuando eso no basta.',
    'Un fondo desenfocado, como en el modo retrato, deja más sitio para la cara.',
  );
}

function at200kb(): OwnText {
  const at = picturesAt('es', '200kb');
  const more = picturesAt('es', '500kb');
  return textOf(
    '200 KB',
    'Reduce una imagen a 200 KB o menos, para una web o la foto de una página de un documento. Recibes la mejor calidad que cabe. Gratis y sin registro.',
    [
      `Quedaron ${at.pixels('busy')} píxeles con calidad ${at.quality('busy')}. En un teléfono se parece mucho a la original.`,
      `Quedaron ${at.pixels('calm')} píxeles con calidad ${at.quality('calm')}, más de los que muestran muchas pantallas.`,
      'Imágenes para una web o un anuncio, y la foto de una página que llena el encuadre. Así se lee la letra normal.',
    ],
    { text: 'Si puedes enviar más, la imagen gana mucho: {page}', variant: '500kb' },
    [
      [
        '¿Cómo fotografío un documento para que basten 200 KB?',
        'Pon el teléfono recto sobre la página, llena el encuadre con ella y usa luz de día. La mesa y las sombras gastan el espacio que necesitan las letras.',
      ],
      [
        'Mi límite es de 500 KB. ¿Es más seguro 200 KB?',
        `No, solo pierdes detalle: la misma foto conservó ${more.pixels('busy')} píxeles con 500 KB y ${at.pixels('busy')} aquí. El resultado nunca supera el límite.`,
      ],
    ],
    'Si son varias páginas, haz un PDF en lugar de enviar varias fotos.',
    'Una web carga antes con imágenes de este tamaño que con fotos enteras del teléfono.',
  );
}

function at500kb(): OwnText {
  const at = picturesAt('es', '500kb');
  return textOf(
    '500 KB',
    'Comprime una foto a 500 KB o menos, un tamaño pensado para verla a pantalla completa. Recibes la mejor calidad que cabe. Gratis y sin subir nada.',
    [
      `El resultado tiene ${at.pixels('busy')} píxeles con calidad ${at.quality('busy')}, unas tres quintas partes del ancho original.`,
      `El resultado tiene ${at.pixels('calm')} píxeles con calidad ${at.quality('calm')}, tres cuartas partes del ancho original.`,
      'Verla a pantalla completa, fotos de documentos con letra pequeña y copias pequeñas en papel.',
    ],
    {
      text: 'Para que una foto tranquila conserve todos sus píxeles, dobla el límite: {page}',
      variant: '1mb',
    },
    [
      [
        '¿Por qué recibo menos píxeles, y no solo menos calidad?',
        `Por debajo de una calidad de ${at.quality('busy')}, más o menos, cualquiera ve cuadros y bordes de color. Unos pocos píxeles menos no se notan hasta que amplías.`,
      ],
      [
        '¿Recorto antes o después?',
        'Antes. Recorta primero la original y luego baja el resultado a 500 KB. Así todo el límite va a la parte que quieres mostrar.',
      ],
    ],
    'Después aún puedes recortar la mitad del ancho y tener bastante para una web.',
    'Muchas aplicaciones de mensajes reducen las fotos al enviarlas. Envía la tuya como archivo para que llegue igual.',
  );
}

function at1mb(): OwnText {
  const at = picturesAt('es', '1mb');
  // The words below say that this photograph keeps all of its pixels.
  if (!at.keepsPixels('calm') || at.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return textOf(
    '1 MB',
    'Deja una foto en 1 MB o menos. Normalmente conserva casi todos sus píxeles, suficiente para copias en papel corrientes. Gratis y sin subir nada.',
    [
      `Perdió más o menos una décima parte de su ancho y su alto, hasta ${at.pixels('busy')} píxeles con calidad ${at.quality('busy')}.`,
      `Conservó sus ${at.pixels('calm')} píxeles. Solo bajó la calidad, a ${at.quality('calm')}.`,
      'Copias en papel de medidas corrientes, presentaciones y archivos cuando guardas la original en otro sitio.',
    ],
    { text: 'Para no perder ni un píxel de una foto con mucho detalle: {page}', variant: '2mb' },
    [
      [
        '¿Sirve una foto de 1 MB para imprimir?',
        `Sí, para un álbum o un marco de mesa: hasta la foto con mucho detalle conservó ${at.pixels('busy')} píxeles. Para un póster, envía la original.`,
      ],
      [
        '¿Importa con qué teléfono se hizo?',
        'Solo un poco. Más megapíxeles significa más que quitar, así que los resultados se parecen. Importa más lo que sale en la foto.',
      ],
    ],
    'Una foto con zonas lisas y grandes conserva más píxeles que una llena de formas pequeñas.',
    '¿Envías varias fotos por correo? Diez como estas suman unos 10 MB.',
  );
}

function at2mb(): OwnText {
  const at = picturesAt('es', '2mb');
  if (!at.keepsPixels('calm') || !at.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return textOf(
    '2 MB',
    'Baja una imagen a 2 MB o menos. A tamaño normal no se suele notar la diferencia, y las fotos del teléfono suelen conservar sus píxeles. Gratis.',
    [
      `Conservó todos los píxeles. El archivo pasó de ${at.before('busy')} a ${at.size('busy')} solo por la calidad, ahora de ${at.quality('busy')}.`,
      `También los conservó todos, con calidad ${at.quality('calm')}. La original ocupaba ${at.before('calm')}.`,
      'Casi todo lo que harías con la original: copias grandes, recortarla más tarde o dársela a un diseñador.',
    ],
    { text: 'Para cualquier otro límite, escríbelo en la página principal: {page}' },
    [
      [
        '¿Se distingue una foto de 2 MB de la original?',
        `Una al lado de la otra y ampliadas, quizá, en los dibujos finos. A tamaño normal, no: con calidad ${at.quality('busy')} los cambios son demasiado pequeños.`,
      ],
      [
        'Mi imagen ya ocupa menos de 2 MB. ¿Necesito esto?',
        'No, envíala como está. Guardarla otra vez en JPG incluso puede hacerla crecer, aunque nunca por encima de 2 MB.',
      ],
    ],
    '¿Quieres quitar la ubicación y la fecha? Aquí también se quitan, ocupe lo que ocupe tu imagen.',
    'Elige JPG para fotos. En PNG, una foto del teléfono tendría que perder píxeles para caber.',
  );
}

/** The page for an exact size in pixels. */
function at480x640(): OwnText {
  const at = picturesAt('es', '480x640');
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    description:
      'Redimensiona tu imagen a 480 x 640 píxeles, y muéstrala entera o llena toda la medida. Gratis, sin registro, y tu foto no sale de tu dispositivo.',
    details: {
      heading: 'Qué pasa con tu foto a 480 x 640',
      note,
      items: [
        {
          name: 'Una foto vertical del teléfono',
          text: 'Casi todos los teléfonos hacen fotos con esta forma, así que no se corta ni se añade nada.',
        },
        {
          name: 'Una foto horizontal',
          text: `“Mostrar la imagen entera” la deja con ${height} píxeles de alto, y blanco arriba y abajo. “Llenar la medida” conserva el ${width} % central del ancho.`,
        },
        {
          name: 'Lo que ocupa',
          text: `Nuestras fotos quedaron en ${at.size('busy')} y ${at.size('calm')} con calidad ${at.quality('busy')}.`,
        },
      ],
      next: { text: 'Para otro ancho y otro alto, escríbelos en la página principal: {page}' },
    },
    faq: [
      {
        question: '¿480 x 640 es vertical u horizontal?',
        answer:
          'Vertical: 480 píxeles de ancho y 640 de alto. Si te la piden horizontal, intercambia los dos números.',
      },
      {
        question: 'También hay un límite en KB. ¿Cómo pongo los dos?',
        answer:
          'Escribe el límite en “Tamaño máximo (KB)”. La imagen conserva 480 por 640 píxeles, salvo que el límite sea muy bajo. En el resultado ves su medida.',
      },
      {
        question: 'Mi imagen es más pequeña. ¿Se verá más nítida?',
        answer:
          'No. Se estira, y eso añade píxeles, pero no detalle. Busca una versión más grande.',
      },
      uploaded,
    ],
    goodToKnow: [
      'Las normas para fotos de documentos oficiales varían, así que mira qué piden además de la medida.',
      'Elige PNG si el espacio alrededor debe ser transparente en vez de blanco.',
      'Se quitan la ubicación, la fecha y los datos de la cámara.',
    ],
  };
}

/** By the id of the variant. */
export const pictureSizes: Readonly<Record<string, OwnText>> = {
  '20kb': at20kb(),
  '50kb': at50kb(),
  '100kb': at100kb(),
  '200kb': at200kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '480x640': at480x640(),
};
