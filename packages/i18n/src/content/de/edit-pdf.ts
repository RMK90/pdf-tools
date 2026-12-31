import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'PDF bearbeiten kostenlos online - ohne Anmeldung',
    description:
      'PDF online bearbeiten: Text einfügen, unterschreiben, Formulare ausfüllen, Seiten verschieben, drehen oder löschen. Kostenlos, nichts wird hochgeladen.',
    h1: 'PDF bearbeiten',
    intro:
      'Fügen Sie Text ein, unterschreiben Sie, füllen Sie Formulare aus und ordnen Sie die Seiten, und speichern Sie alles in einer Datei.',
    howTo: [
      'Klicken Sie auf die Seite und schreiben Sie, oder zeichnen Sie unter „Zeichnen“.',
      'Unterschreiben Sie unter „Unterschrift“. Unter „Seiten“ verschieben, drehen oder löschen Sie Seiten.',
      'Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Kann ich Wörter verdecken, indem ich darüber zeichne?',
        answer:
          'Nein. Zeichnungen, Bilder und Stempel liegen über der Seite, und die Wörter darunter lassen sich weiter kopieren. „PDF schwärzen“ entfernt sie.',
      },
      {
        question: 'Kann ich Text ändern, der schon in der PDF steht?',
        answer:
          'Nein. Sie können Text einfügen, aber Wörter und Bilder, die schon in der Datei sind, bleiben, wie sie sind. Um ein Wort zu ändern, bearbeiten Sie das Originaldokument und speichern Sie es neu als PDF.',
      },
      {
        question: 'Was passiert mit meinem Text, wenn ich die Seite verschiebe?',
        answer:
          'Er wandert mit und bleibt an derselben Stelle. Drehen Sie die Seite, dreht er sich mit. Text, den Sie danach einfügen, steht gerade.',
      },
      {
        question: 'Ist das eine digitale Signatur?',
        answer:
          'Nein, nur eine sichtbare Unterschrift wie Tinte auf Papier, ohne Zertifikat. Sie ist weg, sobald Sie eine andere Datei wählen oder die Seite schließen.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Alles geschieht auf Ihrem Gerät. Was Sie eingefügt haben, ist weg, sobald Sie die Seite schließen. Speichern Sie also vorher.',
      },
    ],
    goodToKnow: [
      'Beim Verschieben oder Löschen einer Seite gehen Anhänge, Titel und Verfasser und die Tags für Screenreader verloren. Bei allen anderen Änderungen bleiben sie erhalten.',
      'Links, Lesezeichen und Felder funktionieren auch nach dem Verschieben. Die einer gelöschten Seite verschwinden mit ihr.',
      'Ist die PDF mit einem Passwort geschützt, gilt es auch für die neue Datei. Eine digitale Signatur in der Datei wird ungültig.',
      'Unterschriftsfelder bleiben leer, und Summen im Formular werden nicht berechnet. Tragen Sie sie selbst ein.',
      'Höchstens 500 Texte und Zeichen und 500 Zeichnungen je Datei und 1.000 Zeichen je Textfeld oder Notiz.',
    ],
  },
  name: 'PDF bearbeiten',
  summary: 'Text einfügen, unterschreiben und Seiten ordnen.',
  keywords: [
    'pdf editor',
    'pdf ändern',
    'bearbeiten',
    'in pdf schreiben',
    'seiten verschieben',
    'seiten drehen und löschen',
    'unterschreiben und bearbeiten',
    'pdf online bearbeiten',
    'aendern',
    'in pdf zeichnen',
    'kommentieren',
    'markieren',
    'notiz',
    'stempel',
    'qr-code einfügen',
    'bild in pdf einfügen',
  ],
  labels: {
    start: 'Änderungen speichern',
    working: 'Wird gespeichert…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {},
    says: {
      tabs: 'Was möchten Sie tun?',
      tabText: 'Text',
      tabSign: 'Unterschrift',
      pages: 'Seiten',
      only: 'Wörter, die schon in der Datei stehen, lassen sich nicht ändern.',
      keys: 'Die Pfeiltasten führen von Seite zu Seite, die Eingabetaste öffnet eine. Alt mit einer Pfeiltaste verschiebt die Seite, R dreht sie nach rechts, Umschalt+R nach links, und Entf löscht sie.',
      needsOne: 'Ändern Sie zuerst etwas.',
      tabForm: 'Formular',
      formHow: 'Sie können auch überall neben den Feldern schreiben.',
      formNone:
        'Diese PDF hat keine Felder zum Ausfüllen. Mit „Text“ können Sie überall auf der Seite schreiben.',
      formKeys:
        'Im Formular führt Tab zum nächsten Feld, und die Leertaste kreuzt ein Kästchen an.',
      permanent: 'Antworten fest einfügen',
      // Drawing over the pages.
      tabDraw: 'Zeichnen',
      drawWith: 'Zeichnen mit',
      drawSelect: 'Auswählen',
      drawPen: 'Stift',
      drawLine: 'Linie',
      drawArrow: 'Pfeil',
      drawBox: 'Rechteck',
      drawOval: 'Ellipse',
      drawNote: 'Notiz',
      drawImage: 'Bild',
      drawStamp: 'Stempel',
      drawCode: 'QR-Code',
      drawWidth: 'Stärke',
      drawThin: 'Dünn',
      drawMedium: 'Mittel',
      drawThick: 'Dick',
      drawFill: 'Füllung',
      drawNoFill: 'Ohne',
      drawYellow: 'Gelb',
      drawGreen: 'Grün',
      drawBlue: 'Blau',
      drawPink: 'Rosa',
      drawPenHow: 'Zeichnen Sie mit Maus, Stift oder Finger auf die Seite.',
      drawShapeHow: 'Ziehen Sie über die Seite, um zu zeichnen.',
      drawNoteHow: 'Wählen Sie eine Stelle auf der Seite und schreiben Sie Ihre Notiz.',
      drawAddHow: 'Wählen Sie etwas aus und ziehen Sie es an seinen Platz.',
      drawCodeHow: 'Geben Sie eine Adresse ein. Beim Scannen öffnet das Handy sie.',
      drawSelectHow:
        'Wählen Sie eine Zeichnung aus, um sie zu verschieben, zu ändern oder zu entfernen.',
      drawHides:
        'Das verdeckt nichts: Die Wörter darunter lassen sich weiter kopieren. „PDF schwärzen“ entfernt sie.',
      drawNoteText: 'Ihre Notiz',
      drawNoteNamed: 'Notiz: {text}',
      drawEmptyNote: 'Eine Notiz ist leer. Schreiben Sie etwas hinein oder entfernen Sie sie.',
      drawApproved: 'Genehmigt',
      drawPaid: 'Bezahlt',
      drawDraft: 'Entwurf',
      drawToday: 'Heutiges Datum',
      drawOwnStamp: 'Bild Ihres Stempels',
      drawChooseImage: 'Bild auswählen',
      drawImageNumber: 'Bild {number}',
      drawLink: 'Web- oder E-Mail-Adresse',
      drawAddCode: 'QR-Code einfügen',
      drawNoLink:
        'Geben Sie eine Webadresse ein, zum Beispiel example.com, oder eine E-Mail-Adresse.',
      drawLongLink:
        'Diese Adresse ist zu lang für einen QR-Code, den Handys scannen können. Verwenden Sie eine kürzere.',
      drawTooMany:
        'Eine Datei kann bis zu {count} Zeichnungen haben. Entfernen Sie eine, um eine neue einzufügen.',
    },
  },
  variants: {},
};
