import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'PDF reparieren online kostenlos - beschädigte PDF',
    description:
      'Reparieren Sie eine PDF, die beschädigt ist oder sich nicht öffnen lässt, und sehen Sie, welche Seiten gerettet wurden. Kostenlos und ohne Hochladen.',
    h1: 'PDF reparieren',
    intro:
      'Retten Sie, was in einer beschädigten PDF noch lesbar ist. Die Seiten werden in einer neuen Datei gespeichert, und Sie sehen, was fehlt.',
    howTo: [
      'Klicken Sie auf „PDF reparieren“.',
      'Prüfen Sie, welche Seiten gerettet wurden und ob welche leer sind.',
      'Laden Sie die neue Datei herunter, und behalten Sie die beschädigte vorerst.',
    ],
    faq: [
      {
        question: 'Welche Schäden lassen sich beheben?',
        answer:
          'Schäden an der Struktur: ein fehlendes Seitenverzeichnis, ein verlorener Anfang oder fremde Daten davor. Die Struktur wird aus den gefundenen Seiten neu aufgebaut.',
      },
      {
        question: 'Warum konnte nichts gerettet werden?',
        answer:
          'Wahrscheinlich wurde ein Download zu früh abgebrochen. Die Seitenliste steht oft ganz am Ende, und ohne sie hilft kein Programm. Laden Sie die Datei noch einmal herunter.',
      },
      {
        question: 'Meine PDF öffnet sich nicht. Ist sie beschädigt?',
        answer:
          'Nicht immer. Vielleicht braucht sie ein Passwort oder ist gar keine PDF. Sie erfahren, was zutrifft. Wird kein Schaden gefunden, versuchen Sie ein anderes Programm.',
      },
      {
        question: 'Wird meine Datei hochgeladen?',
        answer: 'Nein. Sie wird auf Ihrem Gerät repariert, und Ihr Original bleibt unverändert.',
      },
    ],
    goodToKnow: [
      'Leere Seiten und Seiten mit unlesbaren Bildern werden mit ihrer Nummer aufgelistet.',
      'Nicht jeder Schaden lässt sich erkennen, etwa eine fehlende Zeile oder falsche Farben. Sehen Sie die Seiten durch, bevor Sie sich darauf verlassen.',
      'Eine reparierte Datei behält ihr Passwort. Fehlen die Daten der Verschlüsselung, hilft auch das richtige Passwort nicht.',
    ],
  },
  name: 'PDF reparieren',
  summary: 'Seiten aus einer beschädigten PDF retten.',
  keywords: [
    'beschädigt',
    'defekt',
    'kaputt',
    'lässt sich nicht öffnen',
    'wiederherstellen',
    'fehlerhaft',
    'beschaedigt',
  ],
  labels: {
    start: 'PDF reparieren',
    working: 'Wird repariert…',
    done: 'Ihre PDF-Datei wurde geprüft',
    options: {},
  },
  variants: {},
};
