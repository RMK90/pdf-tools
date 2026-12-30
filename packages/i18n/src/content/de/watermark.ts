import type { LocalContent } from '../types.ts';

export const watermark: LocalContent = {
  page: {
    title: 'PDF-Wasserzeichen einfügen kostenlos - Text oder Bild',
    description:
      'Wasserzeichen als Text oder Bild in eine PDF einfügen, mit Vorschau vor dem Speichern. Größe, Winkel und Deckkraft wählen Sie. Kostenlos, ohne Hochladen.',
    h1: 'Wasserzeichen in eine PDF einfügen',
    intro:
      'Setzen Sie ein Wort wie „Entwurf“ oder „Vertraulich“, Ihren Namen oder Ihr Logo auf die Seiten. Sie sehen das Ergebnis, während Sie Position, Größe und Deckkraft einstellen.',
    howTo: [
      'Geben Sie Ihren Text ein oder wählen Sie ein Bild.',
      'Stellen Sie Position, Größe und Deckkraft ein. Wählen Sie bei Bedarf einzelne Seiten.',
      'Klicken Sie auf „Wasserzeichen einfügen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Lässt sich das Wasserzeichen wieder entfernen?',
        answer:
          'Ja, mit einem PDF-Editor. Es ist ein Hinweis, kein Schutz. Bewahren Sie Ihr Original auf, denn hier können Sie es nicht mehr entfernen.',
      },
      {
        question: 'Warum sehe ich ein Wasserzeichen unter der Seite nicht?',
        answer:
          'Scans und Seiten mit farbigem Hintergrund verdecken es. Legen Sie es über die Seite und senken Sie die Deckkraft.',
      },
      {
        question: 'Welches Bild eignet sich für ein Logo?',
        answer:
          'Ein PNG mit transparentem Hintergrund. Weißes Papier rund um ein Logo lässt sich hier auch entfernen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Das Wasserzeichen wird auf Ihrem Gerät eingefügt.',
      },
    ],
    goodToKnow: [
      'Der Text darf Umlaute und ß enthalten, und auch arabische, griechische oder kyrillische Buchstaben.',
      'Das Wasserzeichen ist echter Text. Es wird bei der Suche gefunden und kann in kopiertem Text auftauchen.',
      'Soll niemand die Datei öffnen können, schützen Sie sie zusätzlich mit einem Passwort.',
      'Unter der Seite bleibt der Text gut lesbar. Über der Seite liegt das Wasserzeichen auch auf Bildern.',
      'Die Seiten behalten Text, Links und Qualität.',
    ],
  },
  name: 'Wasserzeichen einfügen',
  summary: 'Text oder ein Logo quer über die Seiten legen.',
  keywords: ['stempel', 'logo', 'entwurf', 'vertraulich', 'hintergrund', 'kopie', 'einfuegen'],
  labels: {
    start: 'Wasserzeichen einfügen',
    working: 'Wasserzeichen wird eingefügt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      kind: { label: 'Wasserzeichen', choices: { text: 'Text', picture: 'Bild' } },
      text: { label: 'Text des Wasserzeichens', starts: ['Entwurf', 'Vertraulich', 'Kopie'] },
      bold: { label: 'Fett' },
      colour: { label: 'Farbe' },
      position: {
        label: 'Position',
        choices: {
          diagonal: 'Diagonal',
          'top-left': 'Oben links',
          'top-center': 'Oben Mitte',
          'top-right': 'Oben rechts',
          'middle-left': 'Mitte links',
          'middle-center': 'Mitte',
          'middle-right': 'Mitte rechts',
          'bottom-left': 'Unten links',
          'bottom-center': 'Unten Mitte',
          'bottom-right': 'Unten rechts',
        },
      },
      rotation: { label: 'Drehung in Grad, im Uhrzeigersinn' },
      size: { label: 'Breite in % der Seite' },
      opacity: { label: 'Deckkraft in %' },
      layer: { label: 'Ebene', choices: { above: 'Über der Seite', below: 'Unter der Seite' } },
    },
  },
  variants: {},
};
