import type { LocalContent } from '../types.ts';

export const reorder: LocalContent = {
  page: {
    title: 'Ordenar páginas de un PDF online gratis',
    description:
      'Ordena las páginas de un PDF arrastrándolas a su sitio, y gira o elimina las que haga falta. Gratis, sin registro y sin subir nada.',
    h1: 'Ordenar las páginas de un PDF',
    intro:
      'Arrastra las páginas hasta su nuevo orden. Así puedes organizar un PDF de una vez, porque aquí también se giran y se eliminan páginas. No se sube nada.',
    howTo: [
      'Arrastra cada página a su sitio. En un teléfono, mantenla pulsada primero.',
      'Gira o elimina páginas si hace falta.',
      'Haz clic en Guardar cambios y descarga.',
    ],
    faq: [
      {
        question: '¿Cómo muevo varias páginas a la vez?',
        answer:
          'Selecciónalas y arrastra una: las demás la siguen en orden. En un PC, Mayús y clic selecciona un intervalo, y Ctrl y clic (Cmd en un Mac) añade páginas sueltas.',
      },
      {
        question: '¿Puedo deshacer un cambio?',
        answer:
          'Sí. Deshacer y Rehacer van paso a paso, y “Volver al orden original” te lleva al principio.',
      },
      {
        question: '¿Puedo ordenar las páginas con el teclado?',
        answer:
          'Sí. Ve a una página con las flechas y pulsa Alt con una flecha para moverla. R la gira y Supr la marca para eliminar.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Las páginas se ordenan en tu dispositivo, y funciona sin conexión una vez abierto el archivo.',
      },
    ],
    goodToKnow: [
      'Los enlaces y marcadores siguen llevando a la página correcta. La lista de marcadores mantiene su propio orden.',
      'Si el PDF necesita contraseña, el archivo nuevo la conserva. Los límites para imprimir o copiar no pasan a él.',
      'Funciona bien hasta unos 200 MB y 4000 páginas en un PC, o 60 MB en un teléfono.',
    ],
  },
  name: 'Ordenar páginas',
  summary: 'Arrastra páginas a otro orden, gíralas o elimínalas.',
  keywords: ['organizar pdf', 'reordenar', 'mover páginas', 'cambiar el orden', 'reorganizar'],
  labels: {
    start: 'Guardar cambios',
    working: 'Guardando…',
    done: 'Tu PDF está listo',
    options: {},
  },
  variants: {},
};
