import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Quitar contraseña de un PDF gratis - desbloquear PDF',
    description:
      'Quita la contraseña de un PDF, y también los límites para imprimir, copiar y editar. Gratis, sin registro y sin subir tu archivo a ningún sitio.',
    h1: 'Quitar la contraseña de un PDF',
    intro:
      'Obtén una copia que se abre sin contraseña. También se quitan los límites para imprimir, copiar y editar.',
    howTo: [
      'Escribe la contraseña, si el archivo la pide.',
      'Haz clic en Desbloquear PDF y descarga.',
    ],
    faq: [
      {
        question: '¿Puedo quitar la contraseña sin saberla?',
        answer:
          'No. Aquí no se adivinan contraseñas, y una olvidada no se puede averiguar. Si el archivo se abre sin ninguna, sí se quitan sus límites para imprimir, copiar y editar.',
      },
      {
        question: '¿Cómo desbloqueo un PDF para editarlo o imprimirlo?',
        answer:
          'Haz clic en Desbloquear PDF. Si el archivo se abre sin contraseña, no hay nada que escribir. Tu copia no tiene límites.',
      },
      {
        question: '¿Es legal desbloquear un PDF?',
        answer:
          'Sí, si es tuyo o tienes permiso. La ley y lo que hayas acordado sobre el documento se siguen aplicando.',
      },
      {
        question: '¿Se suben mi archivo o mi contraseña?',
        answer: 'No. El archivo se desbloquea en tu dispositivo, y la contraseña no sale de él.',
      },
    ],
    goodToKnow: [
      'Las páginas, el texto, los marcadores, los enlaces, los comentarios y los campos quedan como están.',
      'Una firma digital ya no es válida en la copia desbloqueada.',
      'Si el archivo no tenía contraseña ni límites, lo obtienes sin cambios.',
      '¿Olvidaste la contraseña? Pídesela a quien te envió el archivo.',
    ],
  },
  name: 'Desbloquear PDF',
  summary: 'Quita la contraseña de un PDF.',
  keywords: [
    'quitar contraseña',
    'desbloquear pdf',
    'desproteger',
    'descifrar',
    'quitar clave',
    'abrir pdf protegido',
    'restricciones',
  ],
  labels: {
    start: 'Desbloquear PDF',
    working: 'Desbloqueando…',
    done: 'Tu PDF está listo',
    options: {},
  },
  variants: {},
};
