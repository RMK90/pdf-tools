import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'PDF a ZIP gratis - comprimir archivos online',
    description:
      'Pasa de PDF a ZIP o junta cualquier tipo de archivo en uno solo. Añade una contraseña o haz que el ZIP quepa en un correo. Gratis y sin subir nada.',
    h1: 'PDF a ZIP',
    intro:
      'Junta PDF, fotos y cualquier otro archivo en un solo ZIP. Ponle una contraseña o reduce los archivos para que quepan en un correo.',
    howTo: [
      'Añade tus archivos, de cualquier tipo.',
      'Elige una contraseña si la necesitas.',
      'Haz clic en Crear ZIP y descárgalo.',
    ],
    faq: [
      {
        question: '¿Qué no puede hacer un ZIP?',
        answer:
          'Apenas reduce los PDF y las fotos, que ya están comprimidos. Y la contraseña no oculta los nombres de los archivos, salvo que marques “Ocultar también los nombres de los archivos”.',
      },
      {
        question: '¿Qué programas abren un ZIP con contraseña?',
        answer:
          'En Windows, un programa como 7-Zip: Windows por sí solo no puede abrirlo. En el teléfono, una app. En un Mac puede hacer falta un programa como Keka.',
      },
      {
        question: '¿Cómo comprimir archivos ZIP para enviar por correo?',
        answer:
          'En “Más opciones”, elige el límite de tu correo. Los PDF y las fotos pierden calidad de imagen hasta que el ZIP cabe. Si no es posible, ningún archivo cambia y puedes crear varios ZIP.',
      },
      {
        question: '¿Se suben mis archivos?',
        answer: 'No. El ZIP se crea en tu dispositivo, y la contraseña no sale de él.',
      },
    ],
    goodToKnow: [
      'Los adjuntos pueden ocupar un 37 % más al enviarse. Por eso, para un límite de 25 MB, el ZIP ocupa como máximo 18,2 MB.',
      'La contraseña admite hasta 99 letras inglesas, cifras y símbolos. Con otras letras, los programas no se ponen de acuerdo.',
      'Los datos ocultos se quitan de PDF, JPG, PNG y WebP. Los archivos de Word, los vídeos y otros no se revisan.',
      'Los nombres repetidos llevan un número, como report (2).pdf.',
      'Hasta 1000 archivos y 500 MB a la vez. Añade los archivos, no las carpetas.',
    ],
  },
  name: 'Crear ZIP',
  summary: 'Junta tus archivos en un solo ZIP.',
  keywords: [
    'comprimir archivos zip para enviar por correo',
    'comprimir archivos',
    'crear zip',
    'adjunto',
    'correo',
    'aes',
    '7-zip',
  ],
  labels: {
    start: 'Crear ZIP',
    working: 'Comprimiendo y comprobando…',
    done: 'Tu ZIP está listo',
    options: {
      password: {
        label: 'Contraseña',
        choices: { none: 'Sin contraseña', aes: 'Con contraseña' },
        hints: {
          none: 'Cualquiera puede abrirlo.',
          aes: 'AES-256. Para abrirlo hace falta un programa como 7-Zip en Windows y una app en el teléfono.',
        },
      },
      hideNames: { label: 'Ocultar también los nombres de los archivos' },
      email: {
        label: 'Que quepa en un correo',
        choices: {
          off: 'Cualquier tamaño',
          mb10: '10 MB',
          mb20: '20 MB',
          mb25: '25 MB',
          other: 'Otro tamaño',
        },
      },
      megabytes: { label: 'Límite del correo en MB' },
      thinScans: {
        label:
          'Permitir menos de 120 píxeles por pulgada en los escaneos: la letra pequeña puede ser difícil de leer',
      },
      clean: { label: 'Quitar los datos ocultos de los PDF y los de la cámara de las fotos' },
    },
    says: {
      folder: 'Es una carpeta o no se puede leer. Añade los archivos.',
      letters: 'Usa solo letras inglesas, cifras y símbolos, 99 como máximo.',
      leftTitle: 'Algunos archivos aún tienen datos ocultos',
      leftWhy:
        'Todavía no se ha creado ningún ZIP. No se pudieron quitar los datos ocultos de estos archivos:',
      'why-locked': 'Necesita una contraseña para abrirse.',
      'why-signed': 'Tiene una firma digital, que se perdería.',
      'why-kind': 'Este formato de imagen no es compatible.',
      'why-refused': 'No se pudo crear una copia sin datos ocultos.',
      leaveOut: plural('Dejar fuera este archivo', 'Dejar fuera estos archivos'),
      asTheyAre: plural('Añadirlo sin cambios', 'Añadirlos sin cambios'),
      packed: plural('{count} archivo, {size} en total', '{count} archivos, {size} en total'),
      'opens-none': 'Windows, macOS, iPhone y Android lo abren sin otro programa.',
      'opens-aes':
        'Tiene contraseña (AES-256). Para abrirlo hace falta un programa como 7-Zip en Windows y una app en el teléfono.',
      fits: 'Cabe en un correo de {limit}.',
      tooLarge:
        'No cabe en un correo de {limit}. El ZIP ocupa {size} y puede ocupar {room} como máximo. Envía menos archivos a la vez.',
      smaller: plural('{count} archivo se ha reducido', '{count} archivos se han reducido'),
      change: 'De {before} a {after}, {saving} menos',
      nothingSmaller: 'No hizo falta reducir ningún archivo.',
      noneSmaller: 'No se ha reducido ningún archivo.',
      cleaned: plural(
        'Se ha revisado {count} PDF o imagen y se han quitado los datos ocultos encontrados.',
        'Se han revisado {count} PDF e imágenes y se han quitado los datos ocultos encontrados.',
      ),
      others: plural(
        '{count} archivo de otro tipo no se ha revisado. Puede tener datos ocultos.',
        '{count} archivos de otro tipo no se han revisado. Pueden tener datos ocultos.',
      ),
      packedAsTheyWere: 'Añadidos con sus datos ocultos',
      wereLeftOut: 'Fuera del ZIP',
      twoSteps:
        'Los nombres de los archivos están ocultos. Para abrirlo, extrae con la contraseña el ZIP que hay dentro y luego abre ese.',
      sizeTitle: 'No cabe en un solo correo',
      sizeWhy:
        'Todavía no se ha creado ningún ZIP ni se ha cambiado ningún archivo. Para un correo de {limit}, puede ocupar {room} como máximo. Incluso con cada archivo reducido al máximo ocuparía {least}.',
      tooLargeAlone: plural(
        'Este archivo es demasiado grande para un correo, incluso reducido al máximo. Crear varios ZIP no ayuda, así que quedaría fuera:',
        'Estos archivos son demasiado grandes para un correo, incluso reducidos al máximo. Crear varios ZIP no ayuda, así que quedarían fuera:',
      ),
      mustShrink: plural(
        'Para que quepa en un correo hay que reducir este archivo:',
        'Para que quepan en un correo hay que reducir estos archivos:',
      ),
      scansKept:
        'Los escaneos conservan al menos 120 píxeles por pulgada. Puedes cambiarlo en “Más opciones”.',
      sendSeveral: plural(
        'Crear {count} ZIP para el correo',
        'Crear {count} ZIP, uno para cada correo',
      ),
      sendOne: plural('Añadirlo sin cambios, {size}', 'Crear un solo ZIP de todos modos, {size}'),
      severalDone: plural('Tu ZIP está listo', 'Tus {count} ZIP están listos'),
      eachFits: plural(
        'Cabe en un correo de {limit}.',
        'Cada ZIP cabe en un correo de {limit}. Envía uno en cada correo.',
      ),
      stayedOut: plural(
        'Fuera de los ZIP, por ser demasiado grande para un correo',
        'Fuera de los ZIP, por ser demasiado grandes para un correo',
      ),
      changeScans:
        'De {before} a {after}, {saving} menos. Sus escaneos tienen ahora {dpi} píxeles por pulgada.',
      saveAll: plural('Guardar el ZIP', 'Guardar los {count} ZIP'),
      mayAsk: 'Tu navegador puede preguntar si permites varias descargas.',
      oneOf: 'archivos {number} de {total}.zip',
    },
  },
  variants: {},
};
