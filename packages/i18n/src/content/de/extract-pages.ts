import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: 'PDF-Seiten extrahieren kostenlos online',
    description:
      'Extrahieren Sie Seiten aus einer PDF in eine neue Datei, oder speichern Sie jede Seite einzeln. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    h1: 'Seiten aus einer PDF extrahieren',
    intro:
      'Speichern Sie die Seiten, die Sie brauchen, als neue PDF oder jede als eigene Datei. Ihr Original bleibt unverändert.',
    howTo: [
      'Klicken Sie auf die Seiten, oder tippen Sie sie ein: 1-3, 5.',
      'Schalten Sie „Eine Datei je Seite“ ein, wenn Sie sie einzeln möchten.',
      'Klicken Sie auf „Seiten extrahieren“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Kann ich jede Seite als eigene Datei speichern?',
        answer:
          'Ja. Wählen Sie die Seiten aus, oder „Alle“, und schalten Sie „Eine Datei je Seite“ ein. Sie laden sie einzeln oder als ZIP herunter, mit der Seitenzahl im Namen.',
      },
      {
        question: 'Verlieren die Seiten an Qualität?',
        answer:
          'Nein. Sie werden unverändert kopiert: Text lässt sich weiterhin markieren, Bilder und Seitengröße bleiben gleich.',
      },
      {
        question: 'Wie behalte ich alles außer ein paar Seiten?',
        answer:
          'Nehmen Sie „Seiten aus einer PDF löschen“. Damit speichern Sie die Datei ohne die markierten Seiten.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät kopiert. Sobald die Datei geöffnet ist, klappt das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Die Seiten behalten ihre ursprüngliche Reihenfolge. Um sie zu ändern, sortieren Sie die neue Datei.',
      'Kommentare, Formularfelder sowie Lesezeichen und Links zwischen den extrahierten Seiten bleiben erhalten. Titel und Verfasser nicht.',
      'Ist die PDF mit einem Passwort geschützt, gilt es auch für die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Funktioniert gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'Seiten extrahieren',
  summary: 'Ausgewählte Seiten als neue PDF speichern.',
  keywords: [
    'herausnehmen',
    'entnehmen',
    'seiten speichern',
    'seiten auswählen',
    'einzelne seiten',
    'herausziehen',
    'auszug',
  ],
  labels: {
    start: 'Seiten extrahieren',
    working: 'Seiten werden extrahiert…',
    done: 'Ihre Seiten sind fertig',
    options: {
      separate: { label: 'Eine Datei je Seite' },
    },
  },
  variants: {},
};
