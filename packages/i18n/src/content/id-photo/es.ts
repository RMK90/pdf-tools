import type { IdPhotoWords } from './types.ts';

export const es: IdPhotoWords = {
  documents: {
    passport: 'Pasaporte',
    'passport-online': 'Pasaporte, trámite en línea',
    'id-card': 'Documento de identidad',
    'id-card-online': 'Documento de identidad, en línea',
    visa: 'Visa',
    'visa-online': 'Visa, trámite en línea',
    'driving-licence': 'Permiso o licencia de conducir',
    'driving-licence-online': 'Licencia de conducir, trámite en línea',
    'residence-permit': 'Permiso de residencia',
    citizenship: 'Ciudadanía',
    'health-card': 'Tarjeta sanitaria',
    'green-card': 'Green card',
    'dv-lottery': 'Lotería de visas (DV)',
    'uscis-forms': 'Otros formularios de USCIS',
    'pr-card': 'Tarjeta de residente permanente',
    'pr-card-online': 'Residente permanente, en línea',
    'pan-photo': 'Foto PAN, con certificado digital',
    'pan-signature': 'Firma PAN, con certificado digital',
    'pan-card': 'Tarjeta PAN, formulario en papel',
    'police-clearance': 'Certificado policial, FRRO',
    'carte-vitale': 'Carte Vitale (tarjeta sanitaria)',
    'transport-card': 'Tarjeta de transporte',
    'age-card': 'Tarjeta de mayoría de edad',
    'usual-photo': 'Foto 3x4 (formularios y carnets)',
    'work-card': 'Libreta de trabajo',
    infantil: 'Foto tamaño infantil',
    credencial: 'Foto tamaño credencial',
    'military-card': 'Cartilla militar',
    absher: 'Absher, trámite en línea',
    'work-permit': 'Permiso de trabajo',
    'emirates-id': 'Emirates ID',
    dni: 'DNI',
    'nie-tie': 'NIE o TIE',
  },
  notices: {
    'ca-passport':
      'La oficina de pasaportes de Canadá no recibe fotos hechas en casa: tiene que tomarlas un fotógrafo. Tu foto sirve para otras tarjetas y formularios.',
    'de-documents':
      'Las oficinas alemanas solo reciben fotos digitales de un fotógrafo registrado o de su propio terminal. Tu foto sirve para otras tarjetas y solicitudes.',
    'fr-documents':
      'Las oficinas francesas solo reciben fotos de un fotógrafo profesional o de una cabina autorizada. Tu foto sirve para otras tarjetas y solicitudes.',
    'fr-licence':
      'La solicitud en línea pide una foto con código, de un fotógrafo o una cabina autorizada. Tu foto sirve para otras tarjetas y solicitudes.',
    'fr-vitale':
      'El seguro de salud pide una foto de un profesional o de una cabina autorizada. Tu foto sirve para otras tarjetas y solicitudes.',
    'br-passport':
      'La Policía Federal de Brasil toma la foto del pasaporte en su oficina. Solo los menores de 5 años llevan una, de 5 × 7 cm con fondo blanco.',
  },
  visas: { 'us-visa': 'Visa americana', schengen: 'Visa Schengen' },
  tool: {
    country: 'País',
    document: 'Documento',
    searched: 'Los más buscados',
    everyCountry: 'Todos los países y regiones',
    alternates: 'Cada oficina puede pedir una medida distinta: mira tu formulario.',
    otherSize: 'Otra medida',
    sizes: 'O una medida',
    mm: '{size} mm',
    cm: '{size} cm',
    inch: '{size} pulgadas',
    pixels: '{pixels} píxeles',
    atDpi: '{pixels} píxeles a {dpi} ppp',
    asked: 'La medida que pide la oficina.',
    usual: 'La medida que se suele pedir. Confírmala con la oficina.',
    hintLines: 'Mueve el marco hasta que la cabeza quede entre las líneas.',
    hintPlain: 'Mueve el marco a la parte que quieres conservar.',
    top: 'Parte superior de la cabeza',
    chin: 'Mentón',
    least: 'Peso desde (KB)',
    most: 'Peso hasta (KB)',
    form: 'De mi formulario',
    formHint: 'Escribe los números de tu formulario o convocatoria.',
    unit: 'Unidad',
    unitPixels: 'Píxeles',
    unitCm: 'Centímetros',
    width: 'Ancho',
    height: 'Alto',
    signature: 'Es una firma',
    within: 'El archivo pesa {size}, dentro de tus límites.',
    tooSmall: 'El archivo pesa solo {size}. Con {pixels} píxeles no puede pesar más.',
    tooLarge: 'El archivo todavía pesa {size}. Con {pixels} píxeles no puede pesar menos.',
    sheet: 'Hoja para imprimir',
    paper: 'Papel',
    paperInch: '4 × 6 pulgadas',
    paperPhoto: '10 × 15 cm',
    paperA4: 'A4',
    fileType: 'Archivo',
    sheetCount: 'Fotos en la hoja: {count}',
    sheetHint: 'Imprime al 100 %, sin “ajustar a la página”.',
    sheetSave: 'Descargar la hoja',
  },
  tables: {
    byCountry: 'Medidas por país',
    other: 'Otros documentos',
    others: 'Otros países y regiones',
    newTab: 'se abre en una pestaña nueva',
    marks: 'Qué significan las marcas',
    grades: {
      A: 'Sin marca: leímos la medida en una página o un documento de la propia autoridad.',
      B: '† Viene de un documento oficial que solo vimos en resultados de búsqueda o que otra persona leyó por nosotros.',
      C: '* Es la medida que se suele pedir, según una empresa que vende fotos. Confírmala con la oficina antes de imprimir.',
    },
    caption:
      'Medidas de la foto para pasaporte, documento de identidad y visa, ancho por alto. Los píxeles son a 300 ppp.',
    captionOther:
      'Medidas de la foto para otros documentos, ancho por alto. Los píxeles son a 300 ppp.',
    source: 'Fuente, {date}',
    checked:
      'Revisamos la lista por última vez el {date}. Las medidas sin * enlazan a su fuente, con el día en que se leyó.',
    jump: 'Ir a un país',
    filter: {
      label: 'Busca un país o un documento',
      placeholder: 'Prueba “México” o “licencia”',
      found: 'Resultados: {count}',
      none: 'No hay resultados. Prueba con el nombre de un país.',
    },
    country: 'País',
    passport: 'Pasaporte',
    idCard: 'Documento de identidad',
    visa: 'Visa',
    document: 'Documento',
    size: 'Medida',
  },
  page: {
    title: 'Medidas de foto carnet y pasaporte por país - cm y píxeles',
    description:
      'Medidas de la foto de carnet, pasaporte y visa por país, en mm, cm, pulgadas y píxeles, con la fuente oficial si la hay. Recorta gratis a cada medida.',
    h1: 'Medidas de la foto de carnet, pasaporte y visa por país',
    intro:
      'En la mayoría de los países, la foto de pasaporte mide 35 × 45 mm, que son 413 × 531 píxeles a 300 ppp. En España mide 26 × 32 mm, o 307 × 378 píxeles, igual que la del DNI. La visa americana pide 2 × 2 pulgadas, o 600 × 600 píxeles. Elige una medida en la tabla y la herramienta se abre con ella.',
    howTo: [],
    faq: [
      {
        question: '¿Cuánto mide la foto de pasaporte en cm, pulgadas y píxeles?',
        answer:
          '35 × 45 mm son 3,5 × 4,5 cm, unas 1,4 × 1,8 pulgadas, o 413 × 531 píxeles a 300 ppp. La de España, 26 × 32 mm, son 2,6 × 3,2 cm.',
      },
      {
        question: '¿Sirve la misma foto para el pasaporte y la visa?',
        answer:
          'Solo si las dos medidas son iguales. La foto de pasaporte de México y la visa Schengen miden 35 × 45 mm. La visa americana pide 2 × 2 pulgadas, así que necesita otra.',
      },
      {
        question: '¿Qué tamaño de foto piden la visa americana y la Schengen?',
        answer:
          'La americana, 2 × 2 pulgadas en papel, unos 5 × 5 cm, o una imagen cuadrada de 600 × 600 a 1200 × 1200 píxeles. La Schengen, 35 × 45 mm.',
      },
      {
        question: '¿Cuánto miden la foto infantil y la credencial en México?',
        answer:
          'La infantil mide 2,5 × 3 cm y la credencial 3,5 × 5 cm. La de pasaporte mide 3,5 × 4,5 cm. Los nombres cambian de una institución a otra.',
      },
      {
        question: '¿Qué tamaño de foto se usa para el NIE o el TIE?',
        answer:
          'Lo habitual es 26 × 32 mm, la misma medida que la del DNI. Confírmalo en tu cita, porque lo dice una empresa que vende fotos.',
      },
    ],
    goodToKnow: [],
  },
};
