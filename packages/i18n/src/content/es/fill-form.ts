import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'Rellenar PDF online gratis - formularios sin registro',
    description:
      'Rellena los campos de un formulario PDF en la propia página, con tildes y ñ. Gratis, sin registro, y lo que escribes no sale de tu dispositivo.',
    h1: 'Rellenar un formulario PDF',
    intro:
      'Rellena un PDF online, directamente sobre la página. Deja los campos editables o fija tus respuestas para que nadie las cambie. No se sube nada.',
    howTo: [
      'Rellena los campos. Tab pasa al siguiente.',
      'Elige si las respuestas se podrán cambiar.',
      'Haz clic en Guardar cambios y descarga.',
    ],
    faq: [
      {
        question: '¿Por qué mi formulario no tiene campos?',
        answer:
          'Solo parece un formulario: sus líneas y casillas están dibujadas. Usa “Escribir en un PDF” para poner texto encima.',
      },
      {
        question: '¿Por qué algunos formularios oficiales no funcionan aquí?',
        answer:
          'Usan el formato XFA, y a menudo solo dicen “Please wait”. Pocos programas pueden mostrarlo. Pide un formulario PDF normal a quien te lo envió.',
      },
      {
        question: '¿Se calculan los totales?',
        answer:
          'No. Por tu seguridad, aquí nunca se ejecutan los scripts de un documento. Escribe tú los totales y revisa las respuestas, porque el formulario no lo hará.',
      },
      {
        question: '¿Se sube lo que escribo?',
        answer:
          'No. El formulario se rellena y se guarda en tu dispositivo, y tus respuestas no se almacenan.',
      },
    ],
    goodToKnow: [
      'Las respuestas fijadas pasan a ser texto normal. Nadie puede cambiarlas con un clic.',
      'Si editas el campo en otro programa, puede usar otra letra.',
      'Los campos de firma quedan vacíos. Para rellenar un PDF y firmar, usa después “Firmar un PDF”.',
      'Los campos que calcularía un script conservan el valor que tenían.',
    ],
  },
  name: 'Rellenar formulario',
  summary: 'Rellena los campos de un formulario PDF.',
  keywords: [
    'formulario',
    'campos',
    'solicitud',
    'completar',
    'llenar',
    'rellenar pdf y firmar',
    'casillas',
  ],
  labels: {
    start: 'Guardar cambios',
    working: 'Guardando…',
    done: 'Tu PDF está listo',
    options: { flatten: { label: 'Fijar las respuestas, para que no se puedan editar' } },
  },
  variants: {},
};
