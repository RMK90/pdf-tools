import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'Unir PDF online gratis - juntar archivos PDF en uno',
    description:
      'Une archivos PDF y combínalos en uno solo, en el orden que quieras. Gratis, sin registro y sin subir nada: todo ocurre en tu navegador.',
    h1: 'Unir archivos PDF',
    intro:
      'Combina varios PDF en un solo archivo, en el orden que quieras. Se conservan los marcadores, los enlaces y los campos de formulario.',
    howTo: [
      'Añade tus PDF.',
      'Arrástralos hasta dejarlos en orden.',
      'Haz clic en Unir PDF y descarga el resultado.',
    ],
    faq: [
      {
        question: '¿Hay un límite de archivos o de tamaño?',
        answer:
          'Puedes combinar cualquier cantidad de PDF en un solo archivo. El tamaño depende de tu dispositivo: unos 200 MB en total en un PC y 60 MB en un teléfono.',
      },
      {
        question: '¿Se suben mis archivos?',
        answer:
          'No. Se unen en tu dispositivo, y funciona incluso sin conexión una vez cargada la página.',
      },
      {
        question: '¿Puedo juntar en uno solo varios PDF con contraseña?',
        answer: 'Sí, si sabes la contraseña. El archivo unido no tiene ninguna.',
      },
      {
        question: '¿Se conservan marcadores, enlaces y campos de formulario?',
        answer:
          'Sí, igual que los comentarios y el tamaño de las páginas. Las firmas digitales no, así que firma de nuevo después de unir.',
      },
    ],
    goodToKnow: [
      'Los adjuntos y las propiedades del documento (título, autor) no se conservan.',
      'Si dos archivos tienen un campo de formulario con el mismo nombre, el segundo recibe otro para que ambos conserven su valor.',
      'Un archivo que se abre sin contraseña se une tal cual, aunque tuviera limitado imprimir o copiar.',
      'No se pueden añadir más de 500 MB en total.',
    ],
  },
  name: 'Unir PDF',
  summary: 'Junta varios PDF en un solo archivo.',
  keywords: [
    'juntar',
    'combinar',
    'fusionar',
    'agrupar',
    'pegar',
    'mezclar',
    'en uno solo',
    'un solo archivo',
  ],
  labels: { start: 'Unir PDF', working: 'Uniendo…', done: 'Tu PDF está listo', options: {} },
  variants: {},
};
