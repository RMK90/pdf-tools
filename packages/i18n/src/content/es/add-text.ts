import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Escribir en un PDF online gratis - añadir texto',
    description:
      'Escribe en un PDF online: haz clic donde quieras y teclea. Añade también marcas y fechas. Gratis, sin registro y sin subir tu archivo.',
    h1: 'Escribir en un PDF',
    intro:
      'Haz clic en la página para añadir texto a un PDF, marcar casillas o poner la fecha. Sirve también para formularios sin campos. El texto que ya está en el archivo no se puede editar.',
    howTo: [
      'Elige texto, una marca o la fecha, y haz clic en la página.',
      'Escribe. Arrastra para mover, y ajusta tamaño y color.',
      'Haz clic en Guardar cambios y descarga.',
    ],
    faq: [
      {
        question: '¿Puedo editar el texto que ya tiene el PDF?',
        answer:
          'No, solo añadir. Para corregir una palabra, cámbiala en el documento original y expórtalo otra vez a PDF.',
      },
      {
        question: '¿El fondo blanco elimina lo que hay debajo?',
        answer:
          'No, solo lo tapa. El texto de debajo se puede copiar, así que no lo uses para datos privados. “Censurar un PDF” sí los elimina.',
      },
      {
        question: '¿Cómo relleno un formulario que no tiene campos?',
        answer:
          'Haz clic en una línea y escribe tu respuesta, y usa la marca o la cruz en las casillas. Si tiene campos de verdad, “Rellenar un formulario PDF” es más rápido.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Tu texto se añade en tu dispositivo. Desaparece al cerrar la página, así que guarda antes.',
      },
    ],
    goodToKnow: [
      'Hay negrita, pero no cursiva. Las tildes, la ñ y los signos ¿ y ¡ funcionan.',
      'El texto añadido se puede seleccionar y buscar.',
      'Hasta 500 elementos por archivo y 1000 caracteres por cuadro de texto.',
    ],
  },
  name: 'Añadir texto',
  summary: 'Escribe texto, marcas y fechas en cualquier parte de un PDF.',
  keywords: [
    'escribir en pdf',
    'añadir texto a pdf',
    'agregar texto',
    'insertar texto',
    'cuadro de texto',
    'marca',
    'casilla',
    'fecha',
  ],
  labels: {
    start: 'Guardar cambios',
    working: 'Guardando…',
    done: 'Tu PDF está listo',
    options: {},
  },
  variants: {},
};
