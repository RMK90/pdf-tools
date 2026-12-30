import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'PDF a ZIP gratis - comprimir archivos online',
    description:
      'Pasa de PDF a ZIP o junta cualquier tipo de archivo en uno solo. Añade una contraseña o haz que el ZIP quepa en un correo. Gratis y sin subir nada.',
    h1: 'PDF a ZIP',
    intro:
      'Junta PDF, fotos, documentos y cualquier otro archivo en un solo ZIP. Puedes ponerle una contraseña o comprimir archivos ZIP para enviar por correo.',
    howTo: [
      'Añade tus archivos, de cualquier tipo.',
      'Elige una contraseña si la necesitas.',
      'Haz clic en Crear ZIP y descárgalo.',
    ],
    faq: [
      {
        question: '¿Qué no puede hacer un ZIP?',
        answer:
          'Por sí solo casi no reduce los PDF ni las fotos, que ya están comprimidos. Y una contraseña sola no oculta los nombres de los archivos: para eso, marca “Ocultar también los nombres”.',
      },
      {
        question: '¿Qué contraseña elijo?',
        answer:
          'La fuerte (AES-256) para todo lo privado. Windows no la abre por sí mismo: hace falta un programa como 7-Zip. La débil se abre en Windows 10, pero se puede descifrar.',
      },
      {
        question: '¿Cómo hago que el ZIP quepa en un correo?',
        answer:
          'En “Más opciones”, elige el límite de tu correo. Los PDF y las fotos pierden calidad de imagen hasta que el ZIP cabe. Si no cabe, no cambia nada y puedes crear varios ZIP.',
      },
      {
        question: '¿Se suben mis archivos?',
        answer: 'No. El ZIP se crea en tu dispositivo, y la contraseña no sale de él.',
      },
    ],
    goodToKnow: [
      'El correo puede aumentar los adjuntos un 37 % por el camino. Por eso, para un correo de 25 MB, el ZIP tiene como máximo 18,2 MB.',
      'En el teléfono, un ZIP con contraseña fuerte necesita una app. En un Mac puede necesitar un programa como Keka.',
      'Los datos ocultos se quitan de PDF, JPG, PNG y WebP. Los archivos de Word, los vídeos y otros no se revisan.',
      'Los archivos con el mismo nombre reciben un número, como report (2).pdf.',
      'Hasta 1000 archivos y 500 MB a la vez. Añade los archivos, no las carpetas.',
    ],
  },
  name: 'Crear ZIP',
  summary: 'Junta archivos de cualquier tipo en un ZIP que quepa en un correo.',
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
        choices: { none: 'Sin contraseña', strong: 'Contraseña fuerte', weak: 'Contraseña débil' },
        hints: {
          none: 'Cualquiera puede abrirlo.',
          strong: 'AES-256. Windows no la abre por sí mismo: hace falta un programa como 7-Zip.',
          weak: 'Se abre en Windows 10 sin otro programa, y Windows 11 puede rechazarla. Se puede descifrar: no sirve para archivos privados.',
        },
      },
      hideNames: { label: 'Ocultar también los nombres' },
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
      megabytes: { label: 'Tamaño del correo en MB' },
      thinScans: {
        label:
          'Permitir menos de 120 píxeles por pulgada en los escaneos: la letra pequeña puede costar de leer',
      },
      clean: { label: 'Quitar antes los datos ocultos de los PDF y los de la cámara de las fotos' },
    },
    says: {
      folder: 'Es una carpeta o no se puede leer. Añade los archivos.',
      letters: 'Usa solo letras inglesas, cifras y signos, 99 como máximo.',
      leftTitle: 'Algunos archivos conservan sus datos ocultos',
      leftWhy:
        'Todavía no hay ningún ZIP. No se pudieron quitar los datos ocultos de estos archivos:',
      'why-locked': 'Necesita una contraseña para abrirse.',
      'why-signed': 'Tiene una firma digital, que una copia modificada perdería.',
      'why-kind': 'Con este tipo de imagen no es posible aquí.',
      'why-refused': 'No se pudo crear una copia sin datos ocultos.',
      leaveOut: plural('Dejar fuera este archivo', 'Dejar fuera estos archivos'),
      asTheyAre: plural('Incluirlo tal como está', 'Incluirlos tal como están'),
      packed: plural('{count} archivo, {size} en total', '{count} archivos, {size} en total'),
      'opens-none': 'Windows, macOS, iPhone y Android lo abren sin otro programa.',
      'opens-strong':
        'Con contraseña fuerte. Para abrirlo, Windows necesita un programa como 7-Zip, y un teléfono, una app.',
      'opens-weak':
        'Con contraseña débil. Windows 10 y macOS lo abren sin otro programa. Se puede descifrar, así que no te fíes de ella.',
      fits: 'Cabe en un correo de {limit}.',
      tooLarge:
        'No cabe en un correo de {limit}. Para eso puede tener {room}, y tiene {size}. Envía menos archivos a la vez.',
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
      packedAsTheyWere: 'Incluidos con sus datos ocultos',
      wereLeftOut: 'Fuera del ZIP',
      twoSteps:
        'Los nombres están ocultos. Se abre en dos pasos: saca con la contraseña el ZIP que hay dentro y luego abre ese.',
      sizeTitle: 'No cabe en un solo correo',
      sizeWhy:
        'Todavía no hay ningún ZIP, y no se ha reducido ningún archivo. Para un correo de {limit}, un ZIP puede tener {room}. Con cada archivo lo más pequeño posible tendría {least}.',
      tooLargeAlone: plural(
        'Este archivo es demasiado grande para un correo por sí solo, incluso reducido al máximo. Más ZIP no lo arreglan, así que queda fuera:',
        'Estos archivos son demasiado grandes para un correo por sí solos, incluso reducidos al máximo. Más ZIP no lo arreglan, así que quedan fuera:',
      ),
      mustShrink: plural(
        'Para que los ZIP quepan hay que reducir este archivo:',
        'Para que los ZIP quepan hay que reducir estos archivos:',
      ),
      scansKept:
        'Los escaneos conservan al menos 120 píxeles por pulgada. Puedes cambiarlo en “Más opciones”.',
      sendSeveral: plural(
        'Crear {count} ZIP para el correo',
        'Crear {count} ZIP, uno para cada correo',
      ),
      sendOne: plural('Incluirlo tal como está, {size}', 'Todo en un solo ZIP, {size}'),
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
