import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Quitar contraseña de un PDF gratis - desbloquear PDF',
    description:
      'Quita la contraseña de un PDF si la conoces, y también los límites para imprimir, copiar y editar. Gratis, sin registro y sin subir nada.',
    h1: 'Quitar la contraseña de un PDF',
    intro:
      'Escribe la contraseña una última vez y recibe una copia que se abre sin ella. Desbloquear un PDF también permite editarlo, imprimirlo y copiar su texto. No se sube nada.',
    howTo: [
      'Escribe la contraseña, si el archivo la pide.',
      'Haz clic en Desbloquear PDF y descarga.',
    ],
    faq: [
      {
        question: '¿Puedo quitar la contraseña sin saberla?',
        answer:
          'No. Aquí no se adivinan ni se descifran contraseñas. Si el archivo se abre sin ninguna, sí se quitan sus límites para imprimir, copiar y editar.',
      },
      {
        question: 'Mi PDF se abre, pero no me deja imprimir ni copiar. ¿Me sirve?',
        answer:
          'Sí. El archivo tiene límites, pero no contraseña para abrirlo, así que no hay nada que escribir. Tu copia no tiene límites.',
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
      'Si el archivo no tenía contraseña ni límites, lo recibes sin cambios.',
      '¿Olvidaste la contraseña? Pídesela a quien te envió el archivo. No se puede deducir del PDF.',
    ],
  },
  name: 'Desbloquear PDF',
  summary: 'Quita una contraseña que conoces y los límites para imprimir.',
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
