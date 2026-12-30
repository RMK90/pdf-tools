import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF in Excel umwandeln - kostenlos, ohne Anmeldung',
    description:
      'Aus den Tabellen Ihrer PDF wird eine Excel-Datei mit Zahlen zum Rechnen, ein Blatt je Tabelle. Kostenlos, und nichts wird hochgeladen.',
    h1: 'Tabellen aus einer PDF in Excel umwandeln',
    intro:
      'Wandeln Sie die Tabellen einer PDF in eine Excel-Datei (.xlsx) um und rechnen Sie mit den Zahlen. Jede Tabelle bekommt ein Blatt, benannt nach ihrer Seite, oder Sie setzen sie auf ein einziges Blatt. Vorher sehen Sie, auf welchen Seiten Tabellen gefunden wurden.',
    howTo: [
      'Wählen Sie eine PDF und sehen Sie, wo Tabellen sind.',
      'Klicken Sie auf „In Excel umwandeln“.',
      'Vergleichen Sie die genannten Seiten und laden Sie die Datei herunter.',
    ],
    faq: [
      {
        question: 'Was kommt nicht mit?',
        answer:
          'Eine Tabelle ohne Linien zwischen den Zellen wird oft nicht erkannt. Sie sehen, auf welchen Seiten etwas wie eine Tabelle aussah, und können stattdessen ganze Seiten übernehmen.',
      },
      {
        question: 'Kann ich mit den Zahlen rechnen?',
        answer:
          'Meistens ja. Beträge und Prozente werden Zahlen. Codes, Telefonnummern und alles mit führender Null bleiben Text, damit keine Ziffer verloren geht.',
      },
      {
        question: 'Warum sind manche Zahlen und Daten Text geblieben?',
        answer:
          '1.234 kann ein Tausender oder ein Bruch sein, 03/04/2026 März oder April. Klären es weder Tabelle noch Datei, bleibt die Zelle Text.',
      },
      {
        question: 'Kann ich einen Scan umwandeln?',
        answer:
          'Nicht direkt. Ein Scan ist ein Foto der Seite und enthält keinen Text zum Übernehmen. Welche Seiten das sind, sehen Sie vorher.',
        next: {
          text: 'Um den Scan vorher durchsuchbar zu machen, nehmen Sie {page}.',
          tool: 'ocr',
        },
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Sie wird auf Ihrem Gerät umgewandelt. Ist die Datei geöffnet, geht das auch offline.',
      },
    ],
    goodToKnow: [
      'Eine PDF enthält keine Formeln. Eine Summe kommt als Zahl mit, nicht als Rechnung.',
      'Farben, Schriften, Bilder und Diagramme fallen weg. Kopfzeilen sind fett und bleiben im Blick.',
      'Öffnet sich Ihre PDF mit einem Passwort, öffnet sich die Excel-Datei ohne.',
      'Ein Diagramm mit Gitterlinien kann für eine Tabelle gehalten werden. Löschen Sie sein Blatt.',
      'Die Zellen werden mit der PDF verglichen. Prüfen Sie wichtige Zahlen trotzdem selbst.',
    ],
  },
  name: 'PDF in Excel',
  summary: 'Macht aus den Tabellen einer PDF eine Excel-Datei mit Zahlen.',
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
        label: 'Was übernommen wird',
        choices: {
          tables: 'Tabellen',
          rows: 'Ganze Seiten',
        },
      },
      sheets: {
        label: 'Blätter',
        choices: {
          each: 'Eins je Tabelle',
          one: 'Auf einem einzigen Blatt',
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
      nothing: 'Keine Scans, Formularfelder oder unlesbaren Buchstaben gefunden.',
      unsure: 'Das sah wie eine Tabelle aus, ließ sich aber nicht als solche lesen.',
      scans: 'Text in Bildern.',
      forms: 'Formularfelder und was darin eingetragen wurde.',
      unreadable: 'Buchstaben, die die PDF nicht benennt. An ihrer Stelle stehen andere Zeichen.',
      pages: {
        one: 'Seite {pages}',
        other: 'Seiten {pages}',
      },
      noTables:
        'Es wurde keine Tabelle gefunden. Sie können ganze Seiten übernehmen: Jede Textzeile wird eine Zeile, an ihren Lücken in Zellen geteilt.',
      rowsToo:
        'Brauchen Sie, was auf diesen Seiten steht? Übernehmen Sie ganze Seiten: Jede Textzeile wird eine Zeile, an ihren Lücken in Zellen geteilt.',
      asRows: 'Ganze Seiten umwandeln',
      noTablesTitle: 'Es wurde keine Tabelle gefunden',
      noTextTitle: 'Es gibt keinen Text zum Übernehmen',
      onlyScans: 'Diese Seiten sind Bilder. Sie enthalten noch keinen Text zum Übernehmen.',
      empty: 'Auf diesen Seiten steht kein Text.',
      flattenFirst: 'So bleiben die Antworten erhalten. Machen Sie sie zuerst zum Teil der Seite:',
      sheets: {
        one: 'Die Datei hat {count} Blatt.',
        other: 'Die Datei hat {count} Blätter.',
      },
      compared: 'Die Zellen wurden Seite für Seite mit der PDF verglichen.',
      same: 'Keine Seite weicht ab.',
      differs:
        'Etwas in den Tabellen weicht von der PDF ab oder fehlt. Vergleichen Sie diese Seiten.',
      byFile:
        'Hier konnte 1.234 zweierlei heißen, und der Rest der Datei hat entschieden. Vergleichen Sie diese Seiten.',
      shown: 'Die Seite, die Sie hier sehen, stammt aus Ihrer PDF.',
    },
    scans: {
      readFirst:
        'So holen Sie zuerst den Text aus den Bildern. Wählen Sie die Datei dort noch einmal aus:',
    },
  },
  variants: {},
};
