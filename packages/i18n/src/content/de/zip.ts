import type { LocalContent } from '../types.ts';

export const zip: LocalContent = {
  page: {
    title: 'PDF in ZIP umwandeln - ZIP-Datei online erstellen',
    description:
      'Wandeln Sie eine PDF in ZIP um oder packen Sie beliebige Dateien zusammen. Mit Passwort oder passend für eine E-Mail. Kostenlos, ohne Hochladen.',
    h1: 'PDF in ZIP umwandeln',
    intro:
      'Packen Sie PDFs, Fotos, Dokumente und alles andere in eine ZIP-Datei. Sie können eine ZIP-Datei erstellen mit Passwort oder so klein, dass sie in eine E-Mail passt.',
    howTo: [
      'Fügen Sie Ihre Dateien hinzu, gleich welcher Art.',
      'Wählen Sie bei Bedarf ein Passwort.',
      'Klicken Sie auf „ZIP erstellen“ und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Was kann eine ZIP-Datei nicht?',
        answer:
          'Allein macht sie PDFs und Fotos nicht spürbar kleiner, denn die sind schon komprimiert. Und ein Passwort allein verbirgt die Dateinamen nicht. Dafür gibt es „Auch die Namen verbergen“.',
      },
      {
        question: 'Welches Passwort soll ich wählen?',
        answer:
          'Das starke (AES-256) für alles Private. Windows öffnet es nicht von selbst, man braucht ein Programm wie 7-Zip. Das schwache öffnet Windows 10, aber es lässt sich knacken.',
      },
      {
        question: 'Wie passt die ZIP-Datei in eine E-Mail?',
        answer:
          'Wählen Sie unter „Weitere Optionen“ die Grenze Ihres Postfachs. PDFs und Fotos verlieren an Bildqualität, bis alles passt. Geht es nicht, bleibt jede Datei, wie sie ist, und Sie können mehrere ZIP-Dateien erstellen.',
      },
      {
        question: 'Werden meine Dateien hochgeladen?',
        answer: 'Nein. Die ZIP-Datei entsteht auf Ihrem Gerät, und das Passwort verlässt es nicht.',
      },
    ],
    goodToKnow: [
      'E-Mail kann Anhänge unterwegs um 37 % vergrößern. Für eine E-Mail mit 25 MB darf die ZIP-Datei daher höchstens 18,2 MB haben.',
      'Auf dem Handy braucht eine ZIP-Datei mit starkem Passwort eine App. Auf dem Mac kann ein Programm wie Keka nötig sein.',
      'Versteckte Daten werden aus PDF, JPG, PNG und WebP entfernt. Word-Dateien, Videos und andere werden nicht untersucht.',
      'Dateien mit gleichem Namen bekommen eine Nummer, etwa report (2).pdf.',
      'Bis zu 1.000 Dateien und 500 MB auf einmal. Fügen Sie Dateien hinzu, keine Ordner.',
    ],
  },
  name: 'ZIP erstellen',
  summary: 'Packt Dateien jeder Art in eine ZIP-Datei, passend für eine E-Mail.',
  keywords: [
    'zip datei erstellen',
    'dateien packen',
    'dateien komprimieren',
    'zippen',
    'e-mail anhang',
    'archiv',
    'aes',
    '7-zip',
  ],
  labels: {
    start: 'ZIP erstellen',
    working: 'Wird gepackt und geprüft…',
    done: 'Ihre ZIP-Datei ist fertig',
    options: {
      password: {
        label: 'Passwort',
        choices: { none: 'Kein Passwort', strong: 'Starkes Passwort', weak: 'Schwaches Passwort' },
        hints: {
          none: 'Jeder kann sie öffnen.',
          strong:
            'AES-256. Windows öffnet es nicht von selbst: Man braucht ein Programm wie 7-Zip.',
          weak: 'Windows 10 öffnet es ohne weiteres Programm, Windows 11 lehnt es vielleicht ab. Es lässt sich knacken und taugt nicht für Privates.',
        },
      },
      hideNames: { label: 'Auch die Namen verbergen' },
      email: {
        label: 'Passend für eine E-Mail',
        choices: {
          off: 'Beliebige Größe',
          mb10: '10 MB',
          mb20: '20 MB',
          mb25: '25 MB',
          other: 'Andere Größe',
        },
      },
      megabytes: { label: 'Größe der E-Mail in MB' },
      thinScans: {
        label:
          'Bei Scans weniger als 120 Pixel pro Zoll erlauben: Kleingedrucktes kann schwer lesbar werden',
      },
      clean: { label: 'Vorher versteckte Daten aus PDFs und Kameradaten aus Fotos entfernen' },
    },
    says: {
      folder: 'Das ist ein Ordner oder nicht lesbar. Fügen Sie die Dateien selbst hinzu.',
      letters: 'Verwenden Sie nur englische Buchstaben, Ziffern und Zeichen, höchstens 99.',
      leftTitle: 'Einige Dateien haben noch ihre versteckten Daten',
      leftWhy:
        'Es ist noch nichts gepackt. Aus diesen Dateien ließen sich die versteckten Daten nicht entfernen:',
      'why-locked': 'Zum Öffnen ist ein Passwort nötig.',
      'why-signed': 'Sie hat eine digitale Signatur, die eine geänderte Kopie verlieren würde.',
      'why-kind': 'Bei dieser Art von Bild geht das hier nicht.',
      'why-refused': 'Eine Kopie ohne versteckte Daten ließ sich nicht erstellen.',
      leaveOut: { one: 'Diese Datei weglassen', other: 'Diese Dateien weglassen' },
      asTheyAre: { one: 'Unverändert einpacken', other: 'Unverändert einpacken' },
      packed: { one: '{count} Datei, zusammen {size}', other: '{count} Dateien, zusammen {size}' },
      'opens-none': 'Windows, macOS, iPhone und Android öffnen sie ohne weiteres Programm.',
      'opens-strong':
        'Mit starkem Passwort. Zum Öffnen braucht Windows ein Programm wie 7-Zip und ein Handy eine App.',
      'opens-weak':
        'Mit schwachem Passwort. Windows 10 und macOS öffnen sie ohne weiteres Programm. Es lässt sich knacken, verlassen Sie sich nicht darauf.',
      fits: 'Sie passt in eine E-Mail mit {limit}.',
      tooLarge:
        'Sie passt nicht in eine E-Mail mit {limit}. Dafür dürfte sie {room} haben, und sie hat {size}. Senden Sie weniger Dateien auf einmal.',
      smaller: {
        one: '{count} Datei wurde verkleinert',
        other: '{count} Dateien wurden verkleinert',
      },
      change: 'Von {before} auf {after}, {saving} kleiner',
      nothingSmaller: 'Keine Datei musste verkleinert werden.',
      noneSmaller: 'Keine Datei wurde verkleinert.',
      cleaned: {
        one: '{count} PDF oder Bild wurde untersucht, gefundene versteckte Daten wurden entfernt.',
        other:
          '{count} PDFs und Bilder wurden untersucht, gefundene versteckte Daten wurden entfernt.',
      },
      others: {
        one: '{count} andere Datei wurde nicht untersucht. Sie kann noch versteckte Daten enthalten.',
        other:
          '{count} andere Dateien wurden nicht untersucht. Sie können noch versteckte Daten enthalten.',
      },
      packedAsTheyWere: 'Mit ihren versteckten Daten eingepackt',
      wereLeftOut: 'Weggelassen',
      twoSteps:
        'Die Namen sind verborgen. Geöffnet wird in zwei Schritten: Holen Sie mit dem Passwort die ZIP-Datei darin heraus und öffnen Sie dann diese.',
      sizeTitle: 'Sie passt nicht in eine einzige E-Mail',
      sizeWhy:
        'Es ist noch nichts gepackt, und keine Datei wurde verkleinert. Für eine E-Mail mit {limit} darf eine ZIP-Datei {room} haben. Selbst mit jeder Datei so klein wie möglich hätte sie {least}.',
      tooLargeAlone: {
        one: 'Diese Datei ist allein schon zu groß für eine E-Mail, auch so klein wie möglich. Mehrere ZIP-Dateien ändern das nicht, sie bleibt also draußen:',
        other:
          'Diese Dateien sind jede für sich zu groß für eine E-Mail, auch so klein wie möglich. Mehrere ZIP-Dateien ändern das nicht, sie bleiben also draußen:',
      },
      mustShrink: {
        one: 'Damit die ZIP-Dateien passen, muss diese Datei verkleinert werden:',
        other: 'Damit die ZIP-Dateien passen, müssen diese Dateien verkleinert werden:',
      },
      scansKept:
        'Scans behalten mindestens 120 Pixel pro Zoll. Das können Sie unter „Weitere Optionen“ ändern.',
      sendSeveral: {
        one: '{count} ZIP-Datei für E-Mail erstellen',
        other: '{count} ZIP-Dateien erstellen, eine je E-Mail',
      },
      sendOne: { one: 'Unverändert einpacken, {size}', other: 'Alles in eine ZIP-Datei, {size}' },
      severalDone: {
        one: 'Ihre ZIP-Datei ist fertig',
        other: 'Ihre {count} ZIP-Dateien sind fertig',
      },
      eachFits: {
        one: 'Sie passt in eine E-Mail mit {limit}.',
        other: 'Jede ZIP-Datei passt in eine E-Mail mit {limit}. Senden Sie eine je E-Mail.',
      },
      stayedOut: {
        one: 'In keiner ZIP-Datei, weil zu groß für eine E-Mail',
        other: 'In keiner ZIP-Datei, weil zu groß für eine E-Mail',
      },
      changeScans:
        'Von {before} auf {after}, {saving} kleiner. Ihre Scans haben jetzt {dpi} Pixel pro Zoll.',
      saveAll: { one: 'ZIP-Datei speichern', other: 'Alle {count} ZIP-Dateien speichern' },
      mayAsk: 'Ihr Browser fragt vielleicht, ob mehrere Downloads erlaubt sind.',
      oneOf: 'Dateien {number} von {total}.zip',
    },
  },
  variants: {},
};
