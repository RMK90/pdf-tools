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
          'Por sí solo casi no reduce los PDF ni las fotos, que ya están comprimidos. Tampoco oculta los nombres de los archivos: cualquiera los ve, incluso con contraseña.',
      },
      {
        question: '¿Qué contraseña elijo?',
        answer:
          'La fuerte (AES-256) para todo lo privado. Windows no la abre por sí mismo: hace falta un programa como 7-Zip. La débil se abre en Windows 10, pero se puede descifrar.',
      },
      {
        question: '¿Cómo hago que el ZIP quepa en un correo?',
        answer:
          'En “Más opciones”, elige el límite de tu correo. Los PDF y las fotos pierden calidad de imagen hasta que el ZIP cabe. Lo demás no cambia. Si no cabe, te lo decimos.',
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
  summary: 'Junta archivos en un ZIP, con contraseña si quieres.',
  keywords: [
    'comprimir archivos zip para enviar por correo',
    'comprimir archivos',
    'crear zip',
    'zip con contraseña',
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
      email: {
        label: 'Que quepa en un correo',
        choices: {
          off: 'Cualquier tamaño',
          '10': '10 MB',
          '20': '20 MB',
          '25': '25 MB',
          other: 'Otro tamaño',
        },
      },
      megabytes: { label: 'Tamaño del correo en MB' },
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
      nothingToShrink: 'Ninguno de los archivos se pudo reducir.',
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
    },
  },
  variants: {},
};
