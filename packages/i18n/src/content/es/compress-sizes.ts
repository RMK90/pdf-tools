import { documentsAt, photoText } from '../measured/index.ts';
import type { Details, Question } from '../types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('es', '2mb').dpi('scan', 1);

const textOf = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Qué cabe en ${size}`,
    note: `Medido con archivos de prueba propios, con escaneos a ${scanDpi} dpi y fotos de ${photoText('es').megapixels} megapíxeles. Los tuyos pueden variar.`,
    items: [
      { name: 'Documentos de texto', text: typed },
      { name: 'Escaneos en color', text: scans },
      { name: 'Fotos del teléfono, una por página', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    { question: '¿Se sube mi archivo?', answer: 'No. Se comprime en tu dispositivo.' },
  ],
  goodToKnow,
});

function at100kb(): OwnText {
  const at = documentsAt('es', '100kb');
  return textOf(
    '100 KB',
    'Comprime PDF a 100 KB o menos para un formulario estricto. Normalmente caben una página escaneada o una carta. Gratis, sin registro y sin subir nada.',
    [
      `10 páginas de texto ocupaban ${at.fits('typed', 10)} y no hizo falta cambiar nada. 50 páginas se quedaron en ${at.misses('typed', 50)} solo de letras y fuentes, que no se pueden reducir.`,
      `Una página cabe justa: ${at.fits('scan', 1)} a ${at.dpi('scan', 1)} dpi, borrosa pero legible. Dos páginas no bajaron de ${at.misses('scan', 2)}.`,
      `Una foto cabe a ${at.dpi('photos', 1)} dpi y dos, a ${at.dpi('photos', 2)}. Cinco no: se quedaron en ${at.misses('photos', 5)}.`,
    ],
    {
      text: '¿Tienes dos páginas escaneadas? Caben en el tamaño siguiente: {page}',
      variant: '200kb',
    },
    [
      [
        '¿Por qué mi escaneo de dos páginas no baja de 100 KB?',
        `Una página escaneada es una sola imagen grande, y la nuestra necesitó unos ${at.leastPage('scan')} incluso con la resolución más baja. Quita una página o escanea en blanco y negro.`,
      ],
      [
        '¿Se puede leer un escaneo tan pequeño?',
        'Los títulos y el texto normal, sí. Las notas al pie y los sellos pueden perderse, así que mira la primera página antes de enviarlo.',
      ],
    ],
    'El texto que no viene de un escaneo sigue nítido con cualquier tamaño, porque no es una imagen.',
    'Los escaneos en blanco y negro ocupan mucho menos que los de color desde el principio.',
  );
}

function at200kb(): OwnText {
  const at = documentsAt('es', '200kb');
  return textOf(
    '200 KB',
    'Deja un PDF en 200 KB o menos, para subir un certificado o un documento de identidad. Una página escaneada suele verse clara. Gratis y sin registro.',
    [
      `Un informe de 50 páginas ocupa ${at.fits('typed', 50)} con sus fuentes, así que pasa sin cambios. 200 páginas son demasiadas: ${at.misses('typed', 200)}.`,
      `Una página conserva ${at.dpi('scan', 1)} dpi, clara en pantalla. Con dos bajan a ${at.dpi('scan', 2)}. Cinco no pasaron de ${at.misses('scan', 5)}.`,
      `Una foto conserva ${at.dpi('photos', 1)} dpi, dos conservan ${at.dpi('photos', 2)} y cinco caben por poco a ${at.dpi('photos', 5)}. Diez se quedaron en ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Dos páginas escaneadas con letra pequeña se leen mejor con más espacio: {page}',
      variant: '300kb',
    },
    [
      [
        '¿Bastan 200 KB para un certificado o un documento de identidad?',
        `Sí, para una página en color: la nuestra quedó en ${at.fits('scan', 1)}. Pon las dos caras del documento en la misma hoja antes de escanear.`,
      ],
      [
        'Tengo cinco páginas escaneadas. ¿Qué hago?',
        'Envía solo las páginas que te piden, repártelas en dos archivos o escanéalas de nuevo en blanco y negro.',
      ],
    ],
    'Cada página de más añade su papel al archivo, y el papel ocupa más que las palabras.',
    `Las imágenes nunca bajan de ${at.dpi('scan', 2)} dpi, así que un escaneo largo puede superar el límite.`,
  );
}

function at300kb(): OwnText {
  const at = documentsAt('es', '300kb');
  return textOf(
    '300 KB',
    'Reduce un PDF a 300 KB o menos para un formulario con límite. Una o dos páginas escaneadas suelen leerse bien. Gratis, sin registro y sin subir nada.',
    [
      `Cartas, contratos e informes pasan tal cual: 50 páginas ocuparon ${at.fits('typed', 50)}. 200 páginas se quedaron en ${at.misses('typed', 200)}.`,
      `Una página a ${at.dpi('scan', 1)} dpi se parece mucho al papel, y dos comparten el espacio a ${at.dpi('scan', 2)}. El límite está en unas ${at.most('scan')} páginas.`,
      `Dos fotos conservan ${at.dpi('photos', 2)} dpi y cinco, ${at.dpi('photos', 5)}. Diez son demasiadas: ${at.misses('photos', 10)}.`,
    ],
    { text: 'Cinco páginas escaneadas caben en el siguiente: {page}', variant: '500kb' },
    [
      [
        '¿Por qué mi resultado queda muy por debajo de 300 KB?',
        `La calidad baja por pasos fijos y obtienes el mejor que cabe. Nuestras cinco fotos quedaron en ${at.fits('photos', 5)}, porque el paso anterior ocupaba demasiado.`,
      ],
      [
        '¿Envío dos páginas escaneadas en un solo archivo?',
        `En dos archivos se ven más nítidas. Sola, nuestra página conservó ${at.dpi('scan', 1)} dpi. Con otra al lado, cada una se quedó en ${at.dpi('scan', 2)}.`,
      ],
    ],
    '300 KB es un máximo, no un tamaño que haya que llenar.',
    `Cinco páginas escaneadas no entraron, con ${at.misses('scan', 5)}, así que quita las que no hagan falta.`,
  );
}

function at500kb(): OwnText {
  const at = documentsAt('es', '500kb');
  return textOf(
    '500 KB',
    'Comprime tu PDF a 500 KB o menos, para una solicitud con unas pocas páginas escaneadas. Obtienes la mejor calidad posible. Gratis y sin subir nada.',
    [
      `Cabe un libro entero. Nuestras 200 páginas eran ${at.fits('typed', 200)} con fuentes, y no necesitaron cambios.`,
      `Una página conserva ${at.dpi('scan', 1)} dpi, dos conservan ${at.dpi('scan', 2)} y cinco entran justas a ${at.dpi('scan', 5)}. Diez seguían en ${at.misses('scan', 10)}.`,
      `Cinco fotos lo llenan a ${at.dpi('photos', 5)} dpi. Diez entran a ${at.dpi('photos', 10)}, bien para mirarlas, pero no para imprimirlas.`,
    ],
    { text: 'Para diez páginas escaneadas, usa este: {page}', variant: '1mb' },
    [
      [
        '¿Puedo imprimir después el escaneo?',
        `Una sola página, sí: a ${at.dpi('scan', 1)} dpi, las letras tienen bordes limpios en papel. Cinco se ven borrosas impresas, así que guarda el original.`,
      ],
      [
        '¿Cuántas páginas de un contrato caben en 500 KB?',
        `200 si se guardó desde un procesador de textos, pero solo unas ${at.most('scan')} si se escaneó en color.`,
      ],
    ],
    'En un contrato firmado, usa el documento de texto y añade solo la página de la firma escaneada. Así ahorras casi todo el espacio.',
    `Dos páginas escaneadas a ${at.dpi('scan', 2)} dpi se leen bien en pantalla.`,
  );
}

function at1mb(): OwnText {
  const at = documentsAt('es', '1mb');
  return textOf(
    '1 MB',
    'Reduce el tamaño de un PDF a 1 MB o menos, para varios documentos en un solo envío. Unas cinco páginas escaneadas suelen verse claras. Gratis.',
    [
      `Casi nunca hay problema: 200 páginas usaron menos de la mitad. Solo 1000 páginas de puro texto se pasaron, con ${at.misses('typed', 1000)}.`,
      `Una página conserva ${at.dpi('scan', 1)} dpi, cinco conservan ${at.dpi('scan', 5)} y se ven claras en pantalla, y diez quedan borrosas a ${at.dpi('scan', 10)}. Veinte se quedaron en ${at.misses('scan', 20)}.`,
      `Cinco fotos a ${at.dpi('photos', 5)} dpi, diez a ${at.dpi('photos', 10)} o veinte a ${at.dpi('photos', 20)}.`,
    ],
    {
      text: '¿Más de diez páginas escaneadas? En el siguiente entran veinte: {page}',
      variant: '2mb',
    },
    [
      [
        '¿Cómo puede un archivo perder casi todo su tamaño?',
        `Los escáneres guardan más detalle del que ves. Nuestras diez páginas pasaron de ${at.before('scan', 10)} a ${at.fits('scan', 10)} cuando sus imágenes bajaron de ${scanDpi} a ${at.dpi('scan', 10)} dpi.`,
      ],
      [
        '¿Puedo juntar varios documentos en un archivo de 1 MB?',
        'Sí. Unas cinco páginas escaneadas entran bien. Cerca de diez, la letra pequeña sufre.',
      ],
    ],
    'Añade los documentos de texto desde su archivo original, no impresos y escaneados. Apenas ocupan y dejan más sitio para los escaneos.',
  );
}

function at2mb(): OwnText {
  const at = documentsAt('es', '2mb');
  return textOf(
    '2 MB',
    'Comprime cualquier PDF a 2 MB o menos para un portal con límite. Los escaneos cortos suelen quedar bien para imprimir. Gratis y sin subir nada.',
    [
      `Casi todos pasan sin cambios. 200 páginas ocuparon ${at.fits('typed', 200)}, y solo 1000 páginas se pasaron un poco, con ${at.misses('typed', 1000)}.`,
      `Una página pasa tal como se escaneó. Cinco conservan ${at.dpi('scan', 5)} dpi, diez conservan ${at.dpi('scan', 10)} y veinte, ${at.dpi('scan', 20)}.`,
      `Una foto conserva ${at.dpi('photos', 1)} dpi, suficiente para una buena impresión. Cinco conservan ${at.dpi('photos', 5)}, diez ${at.dpi('photos', 10)} y veinte ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Si diez páginas escaneadas tienen que verse nítidas, deja un poco más: {page}',
      variant: '3mb',
    },
    [
      [
        '¿Pierde calidad mi escaneo a 2 MB?',
        `No, si ya está por debajo: nuestra página suelta ocupaba ${at.before('scan', 1)} y volvió intacta. Cinco páginas bajan a ${at.dpi('scan', 5)} dpi, que aún se imprimen bien.`,
      ],
      [
        '¿Cuántas páginas escaneadas caben en 2 MB?',
        `Unas ${at.most('scan')} en color, con la resolución más baja. Cuantas menos haya, más detalle conserva cada una.`,
      ],
    ],
    'Si el escaneo es largo, divide el PDF en dos y envía las dos partes. Así cada página conserva más detalle.',
  );
}

function at3mb(): OwnText {
  const at = documentsAt('es', '3mb');
  const less = documentsAt('es', '2mb');
  return textOf(
    '3 MB',
    'Reduce tu PDF a 3 MB o menos, un tamaño para escaneos de unas diez páginas. La letra pequeña suele seguir legible. Gratis, sin registro y sin subir nada.',
    [
      `Sin límite en la práctica: ni siquiera 1000 páginas de texto, con ${at.fits('typed', 1000)}, necesitaron compresión.`,
      `Diez páginas conservan ${at.dpi('scan', 10)} dpi, suficiente para la letra pequeña. Veinte conservan ${at.dpi('scan', 20)} y cinco, ${at.dpi('scan', 5)}.`,
      `Cinco fotos conservan ${at.dpi('photos', 5)} dpi y diez, ${at.dpi('photos', 10)}, bien en pantalla y en papel. Veinte conservan ${at.dpi('photos', 20)}.`,
    ],
    { text: 'Veinte páginas escaneadas conservan mucho más detalle aquí: {page}', variant: '5mb' },
    [
      [
        '¿Vale la pena usar 3 MB en vez de 2?',
        `Con diez páginas, sí: los escaneos pasaron de ${less.dpi('scan', 10)} a ${at.dpi('scan', 10)} dpi, y las fotos de ${less.dpi('photos', 10)} a ${at.dpi('photos', 10)}. Con cinco páginas escaneadas no hubo diferencia.`,
      ],
      [
        '¿Cuántas hojas escaneadas entran en 3 MB?',
        `Veinte en color ocuparon ${at.fits('scan', 20)}. El tope está en unas ${at.most('scan')}, donde las letras pierden sus bordes.`,
      ],
    ],
    '¿Escaneas las dos caras? Quita los reversos vacíos, porque cada uno cuenta como una página entera.',
  );
}

function at5mb(): OwnText {
  const at = documentsAt('es', '5mb');
  return textOf(
    '5 MB',
    'Lleva un PDF a 5 MB o menos, para enviarlo por correo o a un portal. Diez páginas escaneadas suelen verse casi igual que antes. Gratis y sin subir nada.',
    [
      'Nada que hacer: 1000 páginas de texto llenaron menos de la mitad. Si un documento de texto ocupa más, es que lleva imágenes.',
      `Cinco páginas conservan ${at.dpi('scan', 5)} dpi, diez conservan ${at.dpi('scan', 10)} y veinte, ${at.dpi('scan', 20)}. Todas se leen bien, y hasta diez se imprimen bien.`,
      `Diez fotos conservan ${at.dpi('photos', 10)} dpi, suficiente para un álbum impreso. Veinte conservan ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Para un buen montón de escaneos o un álbum grande, usa más espacio: {page}',
      variant: '10mb',
    },
    [
      [
        '¿Notará alguien que el archivo está comprimido?',
        `Apenas, hasta diez páginas escaneadas: ${at.dpi('scan', 10)} dpi es lo que muestran casi todas las pantallas. En archivos más largos, amplía la letra más pequeña para comprobarlo.`,
      ],
      [
        'Mi archivo sigue por encima de 5 MB. ¿Y ahora?',
        `Quizá tiene más de ${at.most('scan')} páginas escaneadas, o muchos dibujos y fuentes, que no se reducen. En ese caso, divide el PDF por tamaño de archivo.`,
      ],
    ],
    'Antes de descargar puedes comparar la primera página de antes y la de después, una al lado de la otra.',
  );
}

function at10mb(): OwnText {
  const at = documentsAt('es', '10mb');
  const less = documentsAt('es', '5mb');
  return textOf(
    '10 MB',
    'Baja un PDF a 10 MB o menos, para escaneos largos y álbumes de fotos que no se pueden enviar. Obtienes la mejor calidad posible. Gratis y sin registro.',
    [
      'El texto solo nunca llega a tanto. Un documento de más de 10 MB está lleno de imágenes, y esas sí se reducen.',
      `Diez páginas a ${at.dpi('scan', 10)} dpi apenas se distinguen del original, y treinta conservan unos legibles ${at.dpi('scan', 30)}. El límite ronda las ${at.most('scan')} páginas.`,
      `Diez fotos conservan ${at.dpi('photos', 10)} dpi. Treinta pasaron de ${at.before('photos', 30)} a menos de 10 MB, a ${at.dpi('photos', 30)} dpi.`,
    ],
    { text: '¿Tu límite es mayor? Escribe cualquier tamaño en la página principal: {page}' },
    [
      [
        '¿Por qué rechazan mi adjunto si ocupa menos de 10 MB?',
        'El correo hace crecer los adjuntos por el camino, así que un archivo cercano al límite puede pasarse. Apunta a 5 MB para ir sobre seguro.',
      ],
      [
        '¿Uso los 10 MB enteros si puedo?',
        `Sí, si importa la calidad: diez páginas escaneadas conservaron aquí ${at.dpi('scan', 10)} dpi, y ${less.dpi('scan', 10)} con 5 MB. En un teléfono se ven igual, y el archivo pequeño llega antes.`,
      ],
    ],
    'En un documento muy largo, dividirlo por tamaño conserva más detalle que meterlo todo en un solo archivo.',
  );
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, OwnText>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
