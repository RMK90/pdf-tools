import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Editar PDF online gratis - sin registro',
    description:
      'Edita un PDF online: añade texto, fírmalo, rellena formularios y mueve, gira o elimina páginas. Gratis, sin registro y sin subir tu archivo.',
    h1: 'Editar un PDF',
    intro:
      'Añade texto, firma, rellena formularios y ordena las páginas de un PDF, y guárdalo todo en un solo archivo.',
    howTo: [
      'Haz clic en la página o en un campo y escribe.',
      'Firma en “Firma”, y añade, mueve, gira o elimina páginas en “Páginas”.',
      'Haz clic en Guardar cambios y descarga.',
    ],
    faq: [
      {
        question: '¿Puedo cambiar el texto que ya está en el PDF?',
        answer:
          'Sí, línea por línea, si la fuente del archivo tiene todas las letras que escribes y hay espacio. Los escaneos, las imágenes y el texto en árabe no se pueden cambiar.',
      },
      {
        question: '¿Qué pasa con lo que añadí si muevo la página?',
        answer:
          'Se mueve con ella y queda en el mismo sitio. Si giras la página, el texto gira también. El texto que añadas después sale derecho.',
      },
      {
        question: '¿Puedo deshacer un paso?',
        answer:
          'Sí. “Deshacer” anula lo último que hiciste y “Rehacer” lo recupera. Puedes volver hasta 100 pasos atrás.',
      },
      {
        question: '¿Es una firma digital?',
        answer:
          'No, es visual, como la tinta en papel, y no lleva certificado. Desaparece al elegir otro archivo o cerrar la página.',
      },
      {
        question: '¿Se sube mi archivo?',
        answer:
          'No. Todo se hace en tu dispositivo. Lo que añadiste desaparece al cerrar la página, así que guarda antes.',
      },
    ],
    goodToKnow: [
      'Al añadir, mover o eliminar una página, o guardar solo algunas, se pierden los adjuntos, el título, el autor y las etiquetas para lectores de pantalla.',
      'Los enlaces, los marcadores y los campos siguen funcionando, también los de un PDF añadido. Un campo con un nombre ya usado recibe un número.',
      'Si el PDF necesita contraseña, el archivo nuevo se abre con la misma. La de un PDF añadido no se conserva. Las firmas digitales dejan de ser válidas.',
      'Los campos de firma quedan vacíos y los totales de un formulario no se calculan. Escríbelos tú.',
      'Hasta 500 textos y marcas por archivo y 1000 caracteres por cuadro de texto.',
    ],
  },
  name: 'Editar PDF',
  summary: 'Añade texto a un PDF, fírmalo y ordena sus páginas.',
  keywords: [
    'editor pdf',
    'editor de pdf',
    'modificar pdf',
    'cambiar',
    'escribir en pdf',
    'mover páginas',
    'girar y eliminar páginas',
    'firmar y editar',
    'editar pdf online',
    'añadir páginas',
    'insertar página',
  ],
  labels: {
    start: 'Guardar cambios',
    working: 'Guardando…',
    done: 'Tu PDF está listo',
    options: {},
    says: {
      tabs: '¿Qué quieres hacer?',
      tabText: 'Texto',
      tabSign: 'Firma',
      pages: 'Páginas',
      only: 'Para cambiar texto que ya está en el archivo, elige su línea en «Texto».',
      keys: 'Las flechas van de página en página y Entrar abre una. Alt con una flecha mueve la página, R la gira a la derecha, Mayús+R a la izquierda y Supr la elimina.',
      needsOne: 'Primero cambia algo.',
      tabForm: 'Formulario',
      formHow: 'También puedes escribir en cualquier lugar fuera de los campos.',
      formNone:
        'Este PDF no tiene campos para rellenar. Con “Texto” puedes escribir en cualquier lugar de la página.',
      formKeys: 'En un formulario, Tab va al campo siguiente y Espacio marca una casilla.',
      permanent: 'Fijar las respuestas',
      // Lines that are in the file already.
      lines: 'Líneas de esta página',
      lineKeys:
        'Las flechas van de línea en línea y Entrar abre una. Después, Entrar guarda las palabras nuevas y Escape conserva las antiguas.',
      lineOther: 'Línea que no se puede cambiar',
      lineField: 'Texto nuevo para esta línea',
      lineDone: 'Listo',
      lineKeep: 'Conservar la línea antigua',
      lineUnfinished: 'Termina primero la línea abierta o conserva la antigua.',
      lineMissing:
        'La fuente de esta línea no tiene {letters}. Escríbelo de otra forma o conserva la línea antigua.',
      lineLong: 'La parte subrayada no cabe aquí. Acórtala o conserva la línea antigua.',
      lineFont: 'Esta línea no se puede cambiar porque no se pudo comprobar el resultado.',
      lineScript: 'Solo se pueden cambiar las líneas en letras latinas, griegas o cirílicas.',
      lineTurned: 'El texto inclinado o reflejado no se puede cambiar.',
      lineScan:
        'Esta página es una imagen, así que sus palabras no se pueden cambiar. «OCR PDF» permite buscarlas.',
      lineSigned: 'Este PDF tiene una firma digital. Después de un cambio deja de ser válida.',
      lineLeft: {
        one: '{words} sigue en la página {pages}.',
        other: '{words} sigue en las páginas {pages}.',
      },
      lineLeftUnseen:
        'También aparece {words} en el título, un marcador, un comentario o un campo de formulario.',
      lineRedact: 'Para eliminar palabras de todo el archivo, usa «Censurar PDF».',
      lineRefused:
        'Las líneas nuevas no se veían bien en el archivo final. Cambia menos líneas o conserva las antiguas.',
      readerView: 'Vista',
      readerSearch: 'Buscar',
      readerSearchFor: 'Buscar en el PDF',
      readerPrevious: 'Resultado anterior',
      readerNext: 'Resultado siguiente',
      readerFound: '{at} de {count}',
      readerSearching: 'Buscando…',
      readerNone: 'No está en el texto de este PDF',
      readerNoText: 'Este PDF no tiene texto en el que buscar. Puede ser un escaneo.',
      readerContents: 'Índice',
      readerNoContents: 'Este PDF no tiene índice.',
      readerGoTo: 'Ir a la página {page}',
      readerLink: 'Enlace',
      readerAddress: 'Enlace a {address}',
      readerAddressHow: 'Este enlace lleva fuera del PDF. Cópialo y ábrelo en una pestaña nueva.',
      readerCopy: 'Copiar enlace',
      readerHelp:
        'Arrastra sobre las palabras para copiarlas. Ctrl+F busca, y Ctrl con más, menos o 0 cambia el zoom. Re Pág y Av Pág desplazan la vista, e Inicio y Fin van a la primera y a la última página. Para imprimir, guarda el archivo e imprímelo desde ahí.',
      // Pages from elsewhere, and pages as a file of their own.
      addPages: 'Añadir páginas',
      addWhere: 'Dónde',
      addBefore: 'Antes de la página {page}',
      addAfter: 'Después de la página {page}',
      addBlank: 'Página en blanco',
      addFiles: 'PDF o imágenes',
      addOut: 'No añadirlo',
      addLocked: 'Escribe la contraseña del PDF añadido, o no lo añadas.',
      addName: 'Página añadida, en la posición {position}',
      addDone: {
        one: '{count} página añadida.',
        many: '{count} páginas añadidas.',
        other: '{count} páginas añadidas.',
      },
      addSave: 'Guardar algunas páginas',
      addSaveHow:
        'Marca las páginas pequeñas o escribe sus números. Forman un PDF nuevo, con todo lo que les has añadido.',
      addSaveNow: 'Guardar como PDF nuevo',
      addPick: 'Seleccionar la página {page}',
    },
  },
  variants: {},
};
