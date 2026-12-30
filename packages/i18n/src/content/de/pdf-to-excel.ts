import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF in Excel umwandeln - kostenlos, ohne Anmeldung',
    description:
      'Aus den Tabellen Ihrer PDF wird eine Excel-Datei mit echten Zahlen, ein Blatt pro Tabelle. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'Tabellen aus einer PDF in Excel umwandeln',
    intro:
      'Sie bekommen eine Excel-Datei (.xlsx) zum Rechnen, mit einem Blatt pro Tabelle oder allem auf einem Blatt. Schon vorher sehen Sie, auf welchen Seiten Tabellen gefunden wurden.',
    howTo: [
      'Wählen Sie eine PDF und sehen Sie, wo Tabellen sind.',
      'Klicken Sie auf „In Excel umwandeln“.',
      'Vergleichen Sie die genannten Seiten und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Welche Tabellen werden nicht erkannt?',
        answer:
          'Eine Tabelle ohne Linien zwischen den Zellen wird oft nicht erkannt. Sie sehen, auf welchen Seiten etwas wie eine Tabelle aussah, und können stattdessen ganze Seiten umwandeln.',
      },
      {
        question: 'Kann ich mit den Zahlen rechnen?',
        answer:
          'Meistens ja. Beträge und Prozente werden Zahlen. Codes, Telefonnummern und alles mit führender Null bleiben Text, damit keine Ziffer verloren geht.',
      },
      {
        question: 'Warum sind manche Zahlen und Daten Text geblieben?',
        answer:
          '1.234 kann eine Tausender- oder eine Dezimalzahl sein, 03/04/2026 im März oder im April liegen. Klären das weder Tabelle noch Datei, bleibt die Zelle Text.',
      },
      {
        question: 'Kann ich einen Scan umwandeln?',
        answer:
          'Nicht direkt. Ein Scan ist ein Foto der Seite und enthält keinen Text zum Umwandeln. Sie sehen vorher, welche Seiten Scans sind.',
        next: {
          text: 'Um den Scan vorher durchsuchbar zu machen, nehmen Sie {page}.',
          tool: 'ocr',
        },
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät umgewandelt. Sobald die Datei geöffnet ist, klappt das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Eine PDF enthält keine Formeln. Eine Summe steht in Excel nur als Zahl.',
      'Farben, Schriften, Bilder und Diagramme fallen weg. Kopfzeilen sind fett und fixiert.',
      'Verlangt Ihre PDF beim Öffnen ein Passwort, öffnet sich die Excel-Datei trotzdem ohne.',
      'Ein Diagramm mit Gitterlinien kann mit einer Tabelle verwechselt werden. Löschen Sie dann sein Blatt.',
      'Die Zellen werden mit der PDF verglichen. Prüfen Sie wichtige Zahlen trotzdem selbst.',
    ],
  },
  name: 'PDF in Excel',
  summary: 'Tabellen einer PDF in eine Excel-Datei umwandeln.',
  keywords: [
    'pdf in xlsx',
    'pdf zu excel',
    'pdf in excel umwandeln kostenlos',
    'pdf tabelle in excel',
    'tabelle aus pdf auslesen',
    'tabellenkalkulation',
    'xlsx',
  ],
  labels: {
    start: 'In Excel umwandeln',
    working: 'Umwandlung, Seite für Seite…',
    done: 'Ihre Excel-Datei ist fertig',
    options: {
      what: {
        label: 'Was umgewandelt wird',
        choices: {
          tables: 'Tabellen',
          rows: 'Ganze Seiten',
        },
      },
      sheets: {
        label: 'Blätter',
        choices: {
          each: 'Eins pro Tabelle',
          one: 'Alles auf einem Blatt',
        },
      },
    },
    says: {
      sheet: 'Seite {page}',
      allTables: 'Tabellen',
      willTables: 'Jede Tabelle bekommt ein eigenes Blatt.',
      willOne: 'Die Tabellen kommen auf ein Blatt, untereinander.',
      willRows: 'Jede Seite bekommt ein Blatt, jede Textzeile eine Zeile.',
      looking: 'Suche nach Tabellen',
      tables: 'Hier wurden Tabellen gefunden.',
      found: 'Nicht in der Excel-Datei',
      nothing: 'Keine Scans, Formularfelder oder unlesbaren Zeichen gefunden.',
      unsure: 'Das sah wie eine Tabelle aus, ließ sich aber nicht als solche lesen.',
      scans: 'Text in Bildern.',
      forms: 'Formularfelder und was darin eingetragen wurde.',
      unreadable:
        'Zeichen, die die PDF nicht eindeutig zuordnet. An ihrer Stelle stehen andere Symbole.',
      pages: {
        one: 'Seite {pages}',
        other: 'Seiten {pages}',
      },
      noTables:
        'Es wurde keine Tabelle gefunden. Sie können stattdessen ganze Seiten umwandeln: Jede Textzeile wird zu einer Zeile, an Lücken in Zellen aufgeteilt.',
      rowsToo:
        'Brauchen Sie den Inhalt dieser Seiten? Wandeln Sie ganze Seiten um: Jede Textzeile wird zu einer Zeile, an Lücken in Zellen aufgeteilt.',
      asRows: 'Ganze Seiten umwandeln',
      noTablesTitle: 'Es wurde keine Tabelle gefunden',
      noTextTitle: 'Kein Text zum Umwandeln',
      onlyScans: 'Diese Seiten sind Bilder. Sie enthalten noch keinen Text zum Umwandeln.',
      empty: 'Auf diesen Seiten steht kein Text.',
      flattenFirst:
        'Damit die Antworten erhalten bleiben, fügen Sie sie zuerst fest in die Seite ein:',
      sheets: {
        one: 'Die Datei hat {count} Blatt.',
        other: 'Die Datei hat {count} Blätter.',
      },
      compared: 'Die Zellen wurden Seite für Seite mit der PDF verglichen.',
      same: 'Keine Seite weicht ab.',
      differs:
        'Etwas in den Tabellen weicht von der PDF ab oder fehlt. Vergleichen Sie diese Seiten.',
      byFile:
        'Hier konnte 1.234 zwei Dinge bedeuten, und der Rest der Datei hat entschieden. Vergleichen Sie diese Seiten.',
      shown: 'Die Seite, die Sie hier sehen, stammt aus Ihrer PDF.',
    },
    scans: {
      readFirst:
        'So holen Sie zuerst den Text aus den Bildern. Wählen Sie die Datei dort noch einmal aus:',
    },
  },
  variants: {},
};
