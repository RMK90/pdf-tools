import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'PDF bearbeiten kostenlos online - ohne Anmeldung',
    description:
      'PDF online bearbeiten: Text einfügen, unterschreiben, Formulare ausfüllen, Seiten verschieben, drehen oder löschen. Kostenlos, nichts wird hochgeladen.',
    h1: 'PDF bearbeiten',
    intro:
      'Ändern Sie Text, fügen Sie Text und Seiten ein, zeichnen und unterschreiben Sie, füllen Sie Formulare aus und ordnen Sie die Seiten. Gespeichert wird alles in einer Datei.',
    howTo: [
      'Klicken Sie auf Seite oder Zeile und schreiben Sie, oder zeichnen Sie unter „Zeichnen“.',
      'Unterschreiben Sie unter „Unterschrift“. Unter „Seiten“ können Sie Seiten einfügen, verschieben, drehen, zuschneiden oder löschen.',
      'Ein Passwort oder eine kleinere Datei wählen Sie unter „Weitere Optionen“. Klicken Sie auf „Änderungen speichern“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Kann ich Wörter ändern oder verdecken, die schon in der PDF stehen?',
        answer:
          'Ändern lässt sich eine Zeile nach der anderen, aber kein Scan, kein Bild und kein arabischer Text. Einfügen und Zuschneiden löschen nichts: Die Wörter bleiben in der Datei. „PDF schwärzen“ entfernt sie endgültig.',
      },
      {
        question: 'Was passiert mit meinem Text, wenn ich die Seite verschiebe?',
        answer:
          'Er wandert mit und bleibt an derselben Stelle. Drehen Sie die Seite, dreht er sich mit. Text, den Sie danach einfügen, steht gerade.',
      },
      {
        question: 'Kann ich einen Schritt zurücknehmen?',
        answer:
          'Ja. „Rückgängig“ nimmt den letzten Schritt zurück, und „Wiederholen“ holt ihn wieder. Das geht bis zu 100 Schritte weit.',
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
      'Wenn Sie Seiten einfügen, verschieben, löschen oder nur einige speichern, gehen Anhänge, Titel, Verfasser und die Tags für Screenreader verloren. Sonst bleiben sie erhalten.',
      'Links, Lesezeichen und Felder funktionieren weiter, auch die einer eingefügten PDF. Ein Feld, dessen Name schon vorkommt, bekommt eine Nummer dazu.',
      'Ist die PDF mit einem Passwort geschützt, gilt es auch für die neue Datei, wenn Sie kein neues festlegen. Das einer eingefügten PDF gilt nicht. Digitale Signaturen werden ungültig.',
      'Eine geänderte Zeile nimmt nur Buchstaben an, die ihre Schrift enthält, und die Zeilen darunter rücken nicht nach. Unterschriftsfelder bleiben leer, Summen im Formular werden nicht berechnet.',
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
    'Seiten einfügen',
    'Seite hinzufügen',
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
      only: 'Um Text zu ändern, der schon in der Datei steht, wählen Sie unter „Text“ seine Zeile.',
      keys: 'Die Pfeiltasten führen von Seite zu Seite, die Eingabetaste öffnet eine. Alt mit einer Pfeiltaste verschiebt die Seite, R dreht sie nach rechts, Umschalt+R nach links, und Entf löscht sie.',
      needsOne: 'Ändern Sie zuerst etwas.',
      tabForm: 'Formular',
      formHow: 'Sie können auch überall neben den Feldern schreiben.',
      formNone:
        'Diese PDF hat keine Felder zum Ausfüllen. Mit „Text“ können Sie überall auf der Seite schreiben.',
      formKeys:
        'Im Formular führt Tab zum nächsten Feld, und die Leertaste kreuzt ein Kästchen an.',
      permanent: 'Antworten fest einfügen',
      finishCount: { one: '{count} ausgewählt', other: '{count} ausgewählt' },
      finishPassword: 'Passwort festlegen',
      finishSize: 'Dateigröße',
      finishSame: 'So lassen, wie sie ist',
      finishSmaller: 'Datei verkleinern',
      finishSmallerHow: 'Bilder bleiben am Bildschirm scharf.',
      finishEmailHow: 'Bilder verlieren nur so viele Details wie nötig.',
      finishMegabytes: 'Andere Größe in MB',
      finishHidden: 'Versteckte Daten entfernen',
      finishHiddenHow: 'Zum Beispiel Eigenschaften, Anhänge und unsichtbaren Text.',
      finishCropped: 'Auch abgeschnittener Text wird entfernt, Bilder dort bleiben aber erhalten.',
      finishNotes: 'Kommentare und Zeichnungen behalten',
      finishNotesGo: 'Auch was Sie gezeichnet und markiert haben, wird entfernt.',
      finishNotesStay:
        'Auch Kommentare, die schon in der Datei waren, bleiben mit ihren Verfassern erhalten.',
      finishLocked: 'Sie lässt sich nur mit Ihrem neuen Passwort öffnen (AES-256).',
      finishNotSmaller: 'Sie ließ sich nicht verkleinern.',
      finishFits: 'Sie passt in eine E-Mail mit {limit}.',
      finishTooLarge:
        'Sie passt nicht in eine E-Mail mit {limit}. Erlaubt sind höchstens {room}, und kleiner geht es nicht.',
      finishScans:
        'Gescannte Seiten haben jetzt {dpi} Pixel pro Zoll. Kleine Schrift kann schwer lesbar sein.',
      finishCleaned: 'Versteckte Daten wurden entfernt.',
      finishNothing: 'Von den versteckten Daten, nach denen wir suchen, war nichts vorhanden.',
      // In “Text”, where the line above the page says what to do.
      lineHow: 'Klicken Sie auf eine Zeile, um ihren Text zu ändern.',
      lineHowTap: 'Tippen Sie auf eine Zeile, um ihren Text zu ändern.',
      // Lines that are in the file already.
      lines: 'Zeilen dieser Seite',
      lineKeys:
        'Die Pfeiltasten führen von Zeile zu Zeile, die Eingabetaste öffnet eine. Danach übernimmt die Eingabetaste den neuen Text, und Esc behält den alten.',
      lineOther: 'Zeile, die sich nicht ändern lässt',
      lineField: 'Neuer Text für diese Zeile',
      lineDone: 'Fertig',
      lineKeep: 'Alte Zeile behalten',
      lineUnfinished: 'Schließen Sie zuerst die offene Zeile ab, oder behalten Sie die alte.',
      lineMissing:
        'Die Schrift dieser Zeile enthält kein {letters}. Schreiben Sie es anders, oder behalten Sie die alte Zeile.',
      lineLong:
        'Für den unterstrichenen Teil ist hier kein Platz. Kürzen Sie ihn, oder behalten Sie die alte Zeile.',
      lineFont: 'Diese Zeile lässt sich nicht ändern, weil sich das Ergebnis nicht prüfen lässt.',
      lineScript:
        'Nur Zeilen in lateinischer, griechischer oder kyrillischer Schrift lassen sich ändern.',
      lineTurned: 'Schräger oder gespiegelter Text lässt sich nicht ändern.',
      lineScan:
        'Diese Seite ist ein Bild, deshalb lassen sich ihre Wörter nicht ändern. „PDF-Texterkennung (OCR)“ macht sie durchsuchbar.',
      lineSigned: 'Diese PDF hat eine digitale Signatur. Nach einer Änderung ist sie ungültig.',
      lineLeft: {
        one: '{words} steht noch auf Seite {pages}.',
        other: '{words} steht noch auf den Seiten {pages}.',
      },
      lineLeftUnseen:
        'Auch im Titel, in einem Lesezeichen, einem Kommentar oder einem Formularfeld steht {words}.',
      lineRedact: 'Um Wörter aus der ganzen Datei zu entfernen, nutzen Sie „PDF schwärzen“.',
      lineRefused:
        'Die neuen Zeilen sahen in der fertigen Datei nicht richtig aus. Ändern Sie weniger Zeilen, oder behalten Sie die alten.',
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
      readerView: 'Ansicht',
      readerSearch: 'Suchen',
      readerSearchFor: 'In der PDF suchen',
      readerPrevious: 'Vorheriger Treffer',
      readerNext: 'Nächster Treffer',
      readerFound: '{at} von {count}',
      readerSearching: 'Suche läuft…',
      readerNone: 'Nicht im Text dieser PDF',
      readerNoText: 'Diese PDF hat keinen Text zum Durchsuchen. Vielleicht ist sie ein Scan.',
      readerContents: 'Inhalt',
      readerNoContents: 'Diese PDF hat kein Inhaltsverzeichnis.',
      readerGoTo: 'Zu Seite {page}',
      readerLink: 'Link',
      readerAddress: 'Link zu {address}',
      readerAddressHow:
        'Dieser Link führt aus der PDF hinaus. Kopieren Sie ihn und öffnen Sie ihn in einem neuen Tab.',
      readerCopy: 'Link kopieren',
      readerHelp:
        'Ziehen Sie über Wörter, um sie zu kopieren. Strg+F sucht, und Strg mit Plus, Minus oder 0 ändert die Größe der Ansicht. Bild auf und Bild ab blättern, Pos1 und Ende führen zur ersten und letzten Seite. Zum Drucken speichern Sie die Datei und drucken sie von dort.',
      // Pages from elsewhere, and pages as a file of their own.
      addPages: 'Seiten einfügen',
      addWhere: 'Wo',
      addBefore: 'Vor Seite {page}',
      addAfter: 'Nach Seite {page}',
      addBlank: 'Leere Seite',
      addFiles: 'PDF oder Bilder',
      addOut: 'Weglassen',
      addLocked: 'Geben Sie das Passwort der eingefügten PDF ein, oder lassen Sie sie weg.',
      addName: 'Eingefügte Seite, an Stelle {position}',
      addDone: { one: '{count} Seite eingefügt.', other: '{count} Seiten eingefügt.' },
      addSave: 'Einige Seiten speichern',
      addSaveHow:
        'Haken Sie die kleinen Seiten an oder tippen Sie ihre Nummern ein. Daraus wird eine neue PDF, mit allem, was Sie darauf ergänzt haben.',
      addSaveNow: 'Als neue PDF speichern',
      addPick: 'Seite {page} auswählen',
      cropPages: 'Zuschneiden',
      cropHow:
        'Ziehen Sie an den Kanten, um zu wählen, was bleibt. Der Rest wird ausgeblendet, nicht gelöscht.',
      cropNone: 'Ganze Seite zeigen',
      cropChosen: 'Auf diesen Seiten verwenden',
      cropDone: { one: '{count} Seite zugeschnitten.', other: '{count} Seiten zugeschnitten.' },
      cropWhole: 'Die ganze Seite ist wieder zu sehen.',
    },
  },
  variants: {},
};
