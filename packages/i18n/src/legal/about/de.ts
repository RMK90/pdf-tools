import type { LegalText } from '../types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money = {
  without:
    'Diese Website soll sich durch Werbung bezahlen. Noch wird keine gezeigt. Sobald es sie gibt, erfährt Google, welche Seite Sie geöffnet haben, aber Werbung kann Ihre Datei nicht lesen.',
  withAds:
    'Diese Website bezahlt sich durch Werbung. Google erfährt, welche Seite Sie geöffnet haben, aber Werbung kann Ihre Datei nicht lesen.',
};

export const de = (ads: keyof typeof money): LegalText => ({
  title: 'Über diese Website',
  description:
    'Kostenlose Tools für PDF und Bilder, die in Ihrem Browser laufen. Wer sie bezahlt, wo der Quellcode ist und wie Sie den Datenschutz selbst prüfen.',
  h1: 'Über diese Website',
  intro:
    '{operator} ist eine Sammlung kostenloser Tools für PDF und Bilder. Sie laufen in Ihrem Browser, Ihre Dateien bleiben also auf Ihrem Gerät.',
  sections: [
    {
      id: 'tools',
      heading: 'Was Sie hier tun können',
      body: [
        'PDF-Dateien zusammenfügen, teilen, komprimieren, umwandeln, unterschreiben und bearbeiten, oder Bilder verkleinern und umwandeln. Jedes Tool ist kostenlos, auf {languages}, und Sie brauchen sich nicht anzumelden.',
      ],
    },
    { id: 'money', heading: 'Wer das bezahlt', body: [money[ads]] },
    {
      id: 'code',
      heading: 'Der Quellcode ist offen',
      body: [
        'Jeder kann nachlesen, wie die Tools arbeiten. Diese Seite wurde aus {source} erstellt, unter der Lizenz AGPL-3.0-or-later.',
      ],
    },
    {
      id: 'check',
      heading: 'Prüfen Sie den Datenschutz selbst',
      body: [
        [
          'Öffnen Sie ein Tool und fügen Sie eine Datei hinzu.',
          'Trennen Sie die Verbindung: Schalten Sie das WLAN aus oder ziehen Sie das Kabel.',
          'Benutzen Sie das Tool und speichern Sie das Ergebnis.',
        ],
        'Es funktioniert weiter, denn die Arbeit macht Ihr eigenes Gerät. Wer genauer hinsehen will, öffnet in den Entwicklertools des Browsers den Tab für das Netzwerk: Ihre Datei steckt in keiner Anfrage.',
      ],
    },
    {
      id: 'contact',
      heading: 'Kontakt',
      body: [
        'Etwas funktioniert nicht, oder Ihnen fehlt ein Tool? Schreiben Sie an {email}. Bitte hängen Sie keine privaten Dateien an.',
      ],
    },
  ],
});
