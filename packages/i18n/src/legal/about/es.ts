import type { LegalText } from '../types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money = {
  without:
    'Los anuncios pagarán este sitio. Todavía no hay ninguno. Cuando los haya, Google sabrá qué página abriste, pero los anuncios no pueden leer tu archivo.',
  withAds:
    'Los anuncios pagan este sitio. Google sabe qué página abriste, pero los anuncios no pueden leer tu archivo.',
};

export const es = (ads: keyof typeof money): LegalText => ({
  title: 'Acerca de este sitio',
  description:
    'Herramientas gratis para PDF e imágenes que funcionan en tu navegador. Quién las paga, dónde está el código y cómo comprobar que tus archivos no salen.',
  h1: 'Acerca de este sitio',
  intro:
    '{operator} es un conjunto de herramientas gratis para PDF e imágenes. Funcionan en tu navegador, así que tus archivos no salen de tu dispositivo.',
  sections: [
    {
      id: 'tools',
      heading: 'Qué puedes hacer aquí',
      body: [
        'Unir, dividir, comprimir, convertir, firmar y editar PDF, o redimensionar y convertir imágenes. Todas las herramientas son gratis, en {languages}, y no hace falta registrarse.',
      ],
    },
    { id: 'money', heading: 'Quién lo paga', body: [money[ads]] },
    {
      id: 'code',
      heading: 'El código es abierto',
      body: [
        'Cualquiera puede leer cómo funcionan las herramientas. Esta página se creó a partir de {source}, con la licencia AGPL-3.0-or-later.',
      ],
    },
    {
      id: 'check',
      heading: 'Comprueba tú la privacidad',
      body: [
        [
          'Abre una herramienta y añade un archivo.',
          'Desconéctate: apaga el wifi o desconecta el cable.',
          'Usa la herramienta y guarda el resultado.',
        ],
        'Sigue funcionando, porque el trabajo lo hace tu propio dispositivo. Para mirar más de cerca, abre la pestaña de red en las herramientas de desarrollo de tu navegador: tu archivo no está en ninguna petición.',
      ],
    },
    {
      id: 'contact',
      heading: 'Contacto',
      body: [
        '¿Algo no funciona, o te falta una herramienta? Escribe a {email}. No adjuntes archivos privados, por favor.',
      ],
    },
  ],
});
