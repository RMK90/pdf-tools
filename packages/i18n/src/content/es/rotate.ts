import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'Girar PDF online gratis y guardarlo - rotar páginas',
    description:
      'Gira un PDF 90, 180 o 270 grados, una página o el archivo entero, y guárdalo así para siempre. Gratis, sin registro y sin subir nada.',
    h1: 'Girar las páginas de un PDF',
    intro:
      'Pon derecho un PDF y guárdalo así, una página o todas. Rotar un PDF no cambia su calidad, y no se sube nada.',
    howTo: [
      'Gira una página con su botón. Para girar varias, selecciónalas antes.',
      'Haz clic en Guardar cambios y descarga.',
    ],
    faq: [
      {
        question: '¿El giro se guarda en el archivo?',
        answer:
          'Sí. El PDF que descargas se abre derecho en todas partes. Girar una página en un visor muchas veces solo cambia lo que ves tú.',
      },
      {
        question: '¿Se pierde calidad al girar?',
        answer:
          'No. Solo cambia la orientación de la página, así que el texto y las imágenes quedan como estaban.',
      },
      {
        question: '¿Puedo enderezar un escaneo torcido?',
        answer:
          'No. Solo se puede girar un PDF 90 grados cada vez, así que una página torcida unos pocos grados sigue torcida.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Las páginas se giran en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Sin ninguna página seleccionada, “Girar a la izquierda” y “Girar a la derecha” giran el archivo entero.',
      'Si el PDF necesita contraseña, el archivo nuevo la conserva. Los límites para imprimir o copiar no pasan a él.',
      'Funciona bien hasta unos 200 MB y 4000 páginas en un PC, o 60 MB en un teléfono.',
      'Las páginas mantienen su tamaño, así que un PDF girado se imprime en el mismo papel.',
    ],
  },
  name: 'Girar páginas',
  summary: 'Gira una página o el PDF entero, y guárdalo.',
  keywords: [
    'rotar pdf',
    'voltear',
    'enderezar',
    'del revés',
    'orientación',
    'horizontal',
    'vertical',
    '90 grados',
  ],
  labels: {
    start: 'Guardar cambios',
    working: 'Guardando…',
    done: 'Tu PDF está listo',
    options: {},
  },
  variants: {},
};
