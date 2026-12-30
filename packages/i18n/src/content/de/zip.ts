import type { LocalContent } from '../types.ts';

export const zip: LocalContent = {
  page: {
    title: 'PDF in ZIP umwandeln - ZIP-Datei online erstellen',
    description:
      'Wandeln Sie eine PDF in ZIP um oder packen Sie beliebige Dateien in eine ZIP-Datei, mit Passwort oder passend für eine E-Mail. Kostenlos, ohne Hochladen.',
    h1: 'PDF in ZIP umwandeln',
    intro:
      'Packen Sie PDFs, Fotos und beliebige andere Dateien in eine ZIP-Datei. Auf Wunsch mit Passwort oder so klein, dass sie in eine E-Mail passt.',
    howTo: [
      'Fügen Sie Ihre Dateien hinzu, gleich welcher Art.',
      'Wählen Sie bei Bedarf ein Passwort.',
      'Klicken Sie auf „ZIP erstellen“ und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Was kann eine ZIP-Datei nicht?',
        answer:
          'PDFs und Fotos macht sie nicht spürbar kleiner, denn die sind schon komprimiert. Und das Passwort verbirgt die Dateinamen nicht, außer Sie wählen „Auch die Dateinamen verbergen“.',
      },
      {
        question: 'Welche Programme öffnen eine ZIP-Datei mit Passwort?',
        answer:
          'Unter Windows ein Programm wie 7-Zip, denn Windows selbst kann sie nicht öffnen. Auf dem Handy eine App. Auf dem Mac kann ein Programm wie Keka nötig sein.',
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
      'Anhänge können beim Versand um 37 % wachsen. Bei einer Grenze von 25 MB hat die ZIP-Datei daher höchstens 18,2 MB.',
      'Das Passwort darf bis zu 99 englische Buchstaben, Ziffern und Sonderzeichen haben. Mit Umlauten gehen Programme verschieden um.',
      'Versteckte Daten werden aus PDF, JPG, PNG und WebP entfernt. Word-Dateien, Videos und andere werden nicht untersucht.',
      'Doppelte Namen bekommen eine Nummer, etwa report (2).pdf.',
      'Bis zu 1.000 Dateien und 500 MB auf einmal. Fügen Sie Dateien hinzu, keine Ordner.',
    ],
  },
  name: 'ZIP erstellen',
  summary: 'Packt Dateien in eine ZIP-Datei.',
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
        choices: { none: 'Ohne Passwort', aes: 'Mit Passwort' },
        hints: {
          none: 'Jeder kann sie öffnen.',
          aes: 'AES-256. Zum Öffnen braucht Windows ein Programm wie 7-Zip und ein Handy eine App.',
        },
      },
      hideNames: { label: 'Auch die Dateinamen verbergen' },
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
      megabytes: { label: 'Grenze für die E-Mail in MB' },
      thinScans: {
        label:
          'Bei Scans weniger als 120 Pixel pro Zoll erlauben: Kleingedrucktes kann schwer lesbar werden',
      },
      clean: { label: 'Versteckte Daten aus PDFs und Kameradaten aus Fotos entfernen' },
    },
    says: {
      folder: 'Das ist ein Ordner oder nicht lesbar. Fügen Sie die Dateien selbst hinzu.',
      letters: 'Verwenden Sie nur englische Buchstaben, Ziffern und Sonderzeichen, höchstens 99.',
      leftTitle: 'Einige Dateien enthalten noch versteckte Daten',
      leftWhy:
        'Es wurde noch keine ZIP-Datei erstellt. Aus diesen Dateien ließen sich die versteckten Daten nicht entfernen:',
      'why-locked': 'Zum Öffnen ist ein Passwort nötig.',
      'why-signed': 'Sie hat eine digitale Signatur, die verloren ginge.',
      'why-kind': 'Dieses Bildformat wird hier nicht unterstützt.',
      'why-refused': 'Eine Kopie ohne versteckte Daten ließ sich nicht erstellen.',
      leaveOut: { one: 'Diese Datei weglassen', other: 'Diese Dateien weglassen' },
      asTheyAre: { one: 'Unverändert hinzufügen', other: 'Unverändert hinzufügen' },
      packed: { one: '{count} Datei, zusammen {size}', other: '{count} Dateien, zusammen {size}' },
      'opens-none': 'Windows, macOS, iPhone und Android öffnen sie ohne weiteres Programm.',
      'opens-aes':
        'Mit Passwort (AES-256). Zum Öffnen braucht Windows ein Programm wie 7-Zip und ein Handy eine App.',
      fits: 'Sie passt in eine E-Mail mit {limit}.',
      tooLarge:
        'Sie passt nicht in eine E-Mail mit {limit}. Die ZIP-Datei hat {size}, erlaubt sind höchstens {room}. Senden Sie weniger Dateien auf einmal.',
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
      packedAsTheyWere: 'Mit versteckten Daten hinzugefügt',
      wereLeftOut: 'Weggelassen',
      twoSteps:
        'Die Dateinamen sind verborgen. Entpacken Sie zuerst mit dem Passwort die innere ZIP-Datei und öffnen Sie dann diese.',
      sizeTitle: 'Sie passt nicht in eine einzige E-Mail',
      sizeWhy:
        'Es wurde noch keine ZIP-Datei erstellt und keine Datei verändert. Für eine E-Mail mit {limit} darf sie höchstens {room} haben. Selbst mit jeder Datei so klein wie möglich hätte sie {least}.',
      tooLargeAlone: {
        one: 'Diese Datei ist zu groß für eine E-Mail, auch so klein wie möglich. Mehrere ZIP-Dateien helfen nicht, sie würde also weggelassen:',
        other:
          'Diese Dateien sind zu groß für eine E-Mail, auch so klein wie möglich. Mehrere ZIP-Dateien helfen nicht, sie würden also weggelassen:',
      },
      mustShrink: {
        one: 'Für eine E-Mail muss diese Datei verkleinert werden:',
        other: 'Für eine E-Mail müssen diese Dateien verkleinert werden:',
      },
      scansKept:
        'Scans behalten mindestens 120 Pixel pro Zoll. Das können Sie unter „Weitere Optionen“ ändern.',
      sendSeveral: {
        one: '{count} ZIP-Datei für E-Mail erstellen',
        other: '{count} ZIP-Dateien erstellen, eine je E-Mail',
      },
      sendOne: {
        one: 'Unverändert hinzufügen, {size}',
        other: 'Trotzdem eine ZIP-Datei erstellen, {size}',
      },
      severalDone: {
        one: 'Ihre ZIP-Datei ist fertig',
        other: 'Ihre {count} ZIP-Dateien sind fertig',
      },
      eachFits: {
        one: 'Sie passt in eine E-Mail mit {limit}.',
        other: 'Jede ZIP-Datei passt in eine E-Mail mit {limit}. Senden Sie eine je E-Mail.',
      },
      stayedOut: {
        one: 'Weggelassen, weil zu groß für eine E-Mail',
        other: 'Weggelassen, weil zu groß für eine E-Mail',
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
