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
          'Allein macht sie PDFs und Fotos nicht spürbar kleiner, denn die sind schon komprimiert. Auch die Dateinamen verbirgt sie nicht: Jeder kann sie lesen, selbst mit Passwort.',
      },
      {
        question: 'Welches Passwort soll ich wählen?',
        answer:
          'Das starke (AES-256) für alles Private. Windows öffnet es nicht von selbst, man braucht ein Programm wie 7-Zip. Das schwache öffnet Windows 10, aber es lässt sich knacken.',
      },
      {
        question: 'Wie passt die ZIP-Datei in eine E-Mail?',
        answer:
          'Wählen Sie unter „Weitere Optionen“ die Grenze Ihres Postfachs. PDFs und Fotos verlieren an Bildqualität, bis alles passt. Andere Dateien ändern sich nicht. Geht es nicht, erfahren Sie es.',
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
  summary: 'Packt Dateien in eine ZIP-Datei, auf Wunsch mit Passwort.',
  keywords: [
    'zip datei erstellen mit passwort',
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
      email: {
        label: 'Passend für eine E-Mail',
        choices: {
          off: 'Beliebige Größe',
          '10': '10 MB',
          '20': '20 MB',
          '25': '25 MB',
          other: 'Andere Größe',
        },
      },
      megabytes: { label: 'Größe der E-Mail in MB' },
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
      nothingToShrink: 'Keine der Dateien ließ sich verkleinern.',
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
    },
  },
  variants: {},
};
