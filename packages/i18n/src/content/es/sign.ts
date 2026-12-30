import type { LocalContent } from '../types.ts';

export const sign: LocalContent = {
  page: {
    title: 'Firmar PDF online gratis - sin registro, dibuja o escribe',
    description:
      'Firma un PDF online: dibuja tu firma, escríbela o añade una imagen de ella, con la fecha si hace falta. Gratis, sin registro y sin subir nada.',
    h1: 'Firmar un PDF',
    intro:
      'Dibuja tu firma, escribe tu nombre o añade una foto de tu firma. Es una firma visual, como la tinta en papel, y no una firma con certificado.',
    howTo: [
      'Dibuja o escribe tu firma, o añade una imagen de ella.',
      'Arrástrala a su sitio y ajusta su tamaño. Añade la fecha si hace falta.',
      'Haz clic en Firmar PDF y descarga.',
    ],
    faq: [
      {
        question: '¿Es una firma digital?',
        answer:
          'No, es visual y no lleva certificado. No demuestra quién firmó ni que el archivo siga intacto. Si basta o no depende de la ley y de quien la reciba.',
      },
      {
        question: '¿Puedo firmar varias páginas?',
        answer:
          'Sí. Añade tu firma otra vez en otra página, o usa “En todas las páginas” para ponerla en el mismo sitio en todas.',
      },
      {
        question: '¿Cómo uso una foto de mi firma?',
        answer:
          'Firma con un bolígrafo oscuro en papel blanco y haz la foto con buena luz. El papel se puede quitar para que solo se vea la tinta.',
      },
      {
        question: '¿Se suben mi archivo o mi firma?',
        answer:
          'No. Los dos se quedan en tu dispositivo, y tu firma desaparece al cerrar la página.',
      },
    ],
    goodToKnow: [
      'Tu nombre puede llevar tildes y ñ. Hay un solo estilo de letra.',
      'La firma pasa a ser parte de la página. No se mueve como un comentario, pero un editor de PDF aún podría cambiarla.',
      'Una firma con certificado que ya exista deja de ser válida. Pon primero la visual y firma con certificado al final.',
      'Si te piden un certificado, usa un servicio que los emita.',
      '¿El documento es un formulario? Rellénalo primero y fírmalo al final.',
    ],
  },
  name: 'Firmar PDF',
  summary: 'Dibuja o escribe tu firma en un PDF.',
  keywords: ['firma', 'rúbrica', 'iniciales', 'firma electrónica', 'dibujar firma', 'contrato'],
  labels: { start: 'Firmar PDF', working: 'Firmando…', done: 'Tu PDF está listo', options: {} },
  variants: {},
};
