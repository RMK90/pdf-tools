import type { HomeWords } from './types.ts';

export const home: HomeWords = {
  groups: {
    sign: 'Editar y firmar',
    convert: 'Convertir',
    organise: 'Organizar páginas',
    protect: 'Privacidad',
    edit: 'Números y marcas',
    optimise: 'Comprimir',
    images: 'Imágenes',
    files: 'Archivos',
  },
  intro:
    'Edita, convierte, firma y protege PDF gratis. Sin cuenta, y tus documentos nunca se comparten con terceros.',
  ticks: {
    device: 'Los archivos se quedan en tu dispositivo',
    tested: 'Comprobado: no envía nada',
    source: 'Código abierto',
  },
  card: {
    title: 'Abrir un archivo',
    text: 'Un PDF se abre en el editor. Con un escaneo, una imagen o un ZIP, eliges qué hacer.',
    uploads: 'No se sube nada.',
    all: 'Ver todas las herramientas',
  },
  open: {
    drop: 'Suéltalo donde quieras',
    question: '¿Qué quieres hacer?',
    another: 'Elegir otro archivo',
    scan: 'PDF escaneado',
    image: 'Imagen',
    archive: 'Archivo ZIP',
    files: { one: '{count} archivo', many: '{count} archivos', other: '{count} archivos' },
    unknown: 'Ninguna otra herramienta abre aquí este tipo de archivo.',
    mixed: 'Ninguna otra herramienta acepta aquí estos archivos juntos.',
    empty: 'Este archivo está vacío.',
    folder: 'Eso es una carpeta. Elige los archivos que contiene.',
    damaged: 'Este archivo está dañado. Quizá puedas recuperar algunas páginas.',
    tooLarge: 'Es demasiado grande para abrirlo aquí. El límite es de {limit}.',
    notLoaded: 'No se pudo abrir el archivo. Revisa tu conexión y vuelve a intentarlo.',
    again: 'En {tools} elegirás el archivo otra vez, cuando se haya cargado el idioma.',
  },
  measured: {
    title: 'Medido con archivos públicos',
    how: 'Cómo lo probamos',
    word: { figure: 'Conserva el diseño', on: 'comprobado con 55 archivos públicos' },
    arabic: {
      figure: '62 % → 91 %',
      on: 'de las palabras copiadas bien en Chrome, en una página de cada uno de nueve PDF en árabe',
    },
    hidden: { figure: '14 de 56', on: 'PDF públicos tenían texto oculto' },
    ocr: { figure: '7 idiomas', on: 'español y seis más' },
  },
  star: 'Marca una herramienta con la estrella para tenerla arriba.',
  source: { title: 'Código abierto', text: 'Cualquiera puede leer el código.' },
  languages: { title: 'Siete idiomas', text: 'La mayoría de las herramientas, en los siete.' },
  search: {
    pdfTo: 'Comprimir un PDF a {size}',
    imageTo: 'Reducir una imagen a {size}',
    none: 'No hay resultados',
    noneText: 'Prueba con otra palabra, como “unir” o “firmar”.',
    found: {
      one: '{count} resultado. Elige con las flechas y abre con Intro.',
      many: '{count} resultados. Elige con las flechas y abre con Intro.',
      other: '{count} resultados. Elige con las flechas y abre con Intro.',
    },
  },
};
