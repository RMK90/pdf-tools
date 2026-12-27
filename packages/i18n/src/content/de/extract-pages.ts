import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: 'PDF-Seiten extrahieren kostenlos online',
    description:
      'Speichern Sie ausgewählte Seiten einer PDF als neue PDF-Datei, oder jede Seite einzeln. Kostenlos, ohne Anmeldung, und Ihre Datei wird nicht hochgeladen.',
    h1: 'Seiten aus einer PDF extrahieren',
    intro:
      'Holen Sie die Seiten, die Sie brauchen, in eine neue PDF-Datei, oder jede in eine eigene. Ihr Original bleibt unverändert, und nichts wird hochgeladen.',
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
          'Nein. Sie werden genau kopiert. Text lässt sich weiter markieren, und Bilder und Seitengröße bleiben gleich.',
      },
      {
        question: 'Wie behalte ich alles außer ein paar Seiten?',
        answer:
          'Nehmen Sie „Seiten aus einer PDF löschen“. Das speichert die Datei ohne die Seiten, die Sie markieren.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer:
          'Nein. Die Seiten werden auf Ihrem Gerät kopiert. Ist die Datei einmal offen, geht das auch ohne Internet.',
      },
    ],
    goodToKnow: [
      'Die Seiten kommen in ihrer alten Reihenfolge heraus. Möchten Sie eine andere, sortieren Sie danach die neue Datei.',
      'Kommentare, Formularfelder und die Lesezeichen und Links zwischen den gewählten Seiten kommen mit. Titel und Verfasser nicht.',
      'Braucht die PDF ein Passwort, behält es die neue Datei. Einschränkungen beim Drucken oder Kopieren werden nicht übernommen.',
      'Geht gut bis etwa 200 MB und 4.000 Seiten am Computer, am Smartphone bis 60 MB.',
    ],
  },
  name: 'Seiten extrahieren',
  summary: 'Speichert die gewählten Seiten als neue PDF-Datei.',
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
