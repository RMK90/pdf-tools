import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'Proteger PDF con contraseña gratis - poner clave a un PDF',
    description:
      'Protege un PDF con contraseña y cifrado AES-256, para que solo se abra con ella. Gratis, sin registro y sin subir tu archivo a ningún sitio.',
    h1: 'Proteger un PDF con contraseña',
    intro:
      'Pon una contraseña a un PDF para que nadie lo abra sin ella. También puedes limitar que se imprima, se copie o se edite. No se sube nada.',
    howTo: [
      'Escribe una contraseña dos veces.',
      'Elige qué quieres limitar, si hace falta.',
      'Haz clic en Proteger PDF y descarga.',
    ],
    faq: [
      {
        question: '¿Es segura la protección?',
        answer:
          'Sí. El archivo se cifra con AES-256, lo más seguro que admite un PDF. Vale tanto como tu contraseña, así que usa una larga y difícil de adivinar.',
      },
      {
        question: '¿Y si olvido la contraseña?',
        answer:
          'Nadie podrá abrir el archivo, nosotros tampoco. La contraseña no se guarda en ningún sitio, así que conserva tu original en un lugar seguro.',
      },
      {
        question: '¿Funcionan los límites para imprimir y copiar?',
        answer:
          'Solo en los programas que los respetan. Quien tenga la contraseña puede encontrar uno que no lo haga, así que confía en la contraseña y no en ellos.',
      },
      {
        question: '¿Se suben mi archivo o mi contraseña?',
        answer: 'No. El archivo se cifra en tu dispositivo, y la contraseña no sale de él.',
      },
    ],
    goodToKnow: [
      'Para cambiar la contraseña de un PDF protegido, ábrelo aquí con la actual y pon una nueva.',
      'Una firma digital deja de ser válida. Protege primero el archivo y fírmalo después.',
      'La contraseña admite hasta 127 letras y números. Algunos programas tienen problemas con emojis, tildes y la ñ.',
      'Envía la contraseña por otro medio que el archivo, como una llamada o un mensaje.',
      'Unir o convertir después el archivo puede quitarle la contraseña, así que protégelo al final.',
    ],
  },
  name: 'Proteger PDF',
  summary: 'Pon una contraseña a un PDF.',
  keywords: [
    'poner contraseña',
    'clave',
    'cifrar',
    'encriptar',
    'bloquear',
    'seguridad',
    'AES',
    'candado',
  ],
  labels: {
    start: 'Proteger PDF',
    working: 'Cifrando…',
    done: 'Tu PDF está listo',
    options: {
      noPrinting: { label: 'No permitir imprimir' },
      noCopying: { label: 'No permitir copiar texto ni imágenes' },
      noEditing: { label: 'No permitir editar, comentar ni rellenar formularios' },
    },
  },
  variants: {},
};
