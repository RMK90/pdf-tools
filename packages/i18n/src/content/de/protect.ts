import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'PDF mit Passwort schützen - kostenlos online',
    description:
      'Schützen Sie eine PDF mit AES-256-Verschlüsselung, damit sie sich nur mit Ihrem Passwort öffnen lässt. Kostenlos, ohne Anmeldung, ohne Hochladen.',
    h1: 'PDF mit Passwort schützen',
    intro:
      'Sperren Sie eine PDF, damit sie sich nur mit Ihrem Passwort öffnen lässt. Auf Wunsch schränken Sie auch Drucken, Kopieren und Bearbeiten ein.',
    howTo: [
      'Geben Sie zweimal ein Passwort ein.',
      'Wählen Sie, was Sie einschränken möchten, falls überhaupt.',
      'Klicken Sie auf „PDF schützen“ und laden Sie das Ergebnis herunter.',
    ],
    faq: [
      {
        question: 'Wie sicher ist der Schutz?',
        answer:
          'Die Datei wird mit AES-256 verschlüsselt, der stärksten Methode für PDFs. Der Schutz ist so gut wie Ihr Passwort: Nehmen Sie ein langes, das schwer zu erraten ist.',
      },
      {
        question: 'Und wenn ich das Passwort vergesse?',
        answer:
          'Dann kann niemand die Datei öffnen, auch wir nicht. Das Passwort wird nirgends gespeichert. Bewahren Sie Ihr Original also gut auf.',
      },
      {
        question: 'Wirken Einschränkungen beim Drucken und Kopieren wirklich?',
        answer:
          'Nur in Programmen, die sich daran halten. Wer das Passwort hat, findet auch eines, das sie ignoriert. Verlassen Sie sich also auf das Passwort selbst.',
      },
      {
        question: 'Werden meine Datei oder mein Passwort hochgeladen?',
        answer:
          'Nein. Die Datei wird auf Ihrem Gerät verschlüsselt, und das Passwort verlässt es nie.',
      },
    ],
    goodToKnow: [
      'Passwort ändern: Öffnen Sie die geschützte PDF hier mit dem alten und legen Sie ein neues fest.',
      'Eine digitale Signatur wird ungültig. Schützen Sie die Datei zuerst und signieren Sie danach.',
      'Ein Passwort kann bis zu 127 Buchstaben und Ziffern haben. Manche Programme haben Probleme mit Emojis, Umlauten und Akzenten.',
      'Geben Sie das Passwort getrennt von der Datei weiter, etwa am Telefon.',
      'Beim späteren Zusammenfügen oder Umwandeln kann das Passwort wegfallen. Schützen Sie die Datei deshalb zuletzt.',
    ],
  },
  name: 'PDF schützen',
  summary: 'Eine PDF mit einem Passwort sperren.',
  keywords: [
    'verschlüsseln',
    'passwort',
    'kennwort',
    'sperren',
    'sichern',
    'passwortschutz',
    'AES',
    'pdf passwort schützen',
    'schuetzen',
  ],
  labels: {
    start: 'PDF schützen',
    working: 'Wird verschlüsselt…',
    done: 'Ihre PDF-Datei ist fertig',
    options: {
      noPrinting: { label: 'Drucken sperren' },
      noCopying: { label: 'Kopieren von Text und Bildern sperren' },
      noEditing: { label: 'Bearbeiten, Kommentieren und Ausfüllen sperren' },
    },
  },
  variants: {},
};
