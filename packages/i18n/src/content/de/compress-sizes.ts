import { documentsAt, photoText } from '../measured/index.ts';
import type { Details, Question } from '../types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('de', '2mb').dpi('scan', 1);

const textOf = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Was in ${size} passt`,
    note: `Gemessen an eigenen Testdateien, mit Scans in ${scanDpi} dpi und Fotos mit ${photoText('de').megapixels} Megapixeln. Ihre können abweichen.`,
    items: [
      { name: 'Getippte Dokumente', text: typed },
      { name: 'Scans in Farbe', text: scans },
      { name: 'Fotos vom Smartphone, eines je Seite', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    {
      question: 'Wird meine Datei hochgeladen?',
      answer: 'Nein. Sie wird auf Ihrem Gerät komprimiert.',
    },
  ],
  goodToKnow,
});

function at100kb(): OwnText {
  const at = documentsAt('de', '100kb');
  return textOf(
    '100 KB',
    'Komprimieren Sie eine PDF auf höchstens 100 KB, für Formulare mit strenger Grenze. Meist ist Platz für eine gescannte Seite oder einen Brief. Kostenlos.',
    [
      `10 getippte Seiten hatten ${at.fits('typed', 10)} und passten unverändert. 50 Seiten brauchten allein für Buchstaben und Schriften ${at.misses('typed', 50)}, und die schrumpfen nicht.`,
      `Eine Seite passt gerade so: ${at.fits('scan', 1)} bei ${at.dpi('scan', 1)} dpi, etwas unscharf, aber lesbar. Zwei Seiten endeten bei ${at.misses('scan', 2)}.`,
      `Ein Foto passt mit ${at.dpi('photos', 1)} dpi, zwei mit ${at.dpi('photos', 2)}. Fünf passten nicht: Sie endeten bei ${at.misses('photos', 5)}.`,
    ],
    { text: 'Zwei gescannte Seiten? Beide passen in die nächste Größe: {page}', variant: '200kb' },
    [
      [
        'Warum bleibt mein Scan mit zwei Seiten über 100 KB?',
        `Eine gescannte Seite ist ein großes Bild. Unsere brauchte selbst in der niedrigsten Auflösung etwa ${at.leastPage('scan')}. Entfernen Sie eine Seite, oder scannen Sie neu in Schwarz-Weiß.`,
      ],
      [
        'Kann man einen so kleinen Scan noch lesen?',
        'Überschriften und normalen Text schon. Fußnoten und Stempel gehen vielleicht verloren. Prüfen Sie vor dem Verschicken die erste Seite.',
      ],
    ],
    'Getippter Text bleibt bei jeder Größe gestochen scharf, denn er ist kein Bild.',
    'Scans in Schwarz-Weiß sind von Anfang an viel kleiner als farbige.',
  );
}

function at200kb(): OwnText {
  const at = documentsAt('de', '200kb');
  return textOf(
    '200 KB',
    'Verkleinern Sie eine PDF auf höchstens 200 KB, etwa ein Zeugnis oder einen Ausweis für ein Formular. Eine gescannte Seite bleibt meist klar. Kostenlos.',
    [
      `Ein Bericht mit 50 Seiten hat samt Schriften ${at.fits('typed', 50)} und passt unverändert. 200 Seiten sind mit ${at.misses('typed', 200)} zu viel.`,
      `Allein ist eine Seite mit ${at.dpi('scan', 1)} dpi am Bildschirm klar, zu zweit sinken sie auf ${at.dpi('scan', 2)}. Fünf endeten bei ${at.misses('scan', 5)}.`,
      `Ein Foto behält ${at.dpi('photos', 1)} dpi, zwei behalten ${at.dpi('photos', 2)}, und fünf passen gerade noch mit ${at.dpi('photos', 5)}. Zehn endeten bei ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Zwei gescannte Seiten mit kleiner Schrift lesen sich mit mehr Platz besser: {page}',
      variant: '300kb',
    },
    [
      [
        'Genügen 200 KB für ein Zeugnis oder einen Ausweis?',
        `Ja, für eine Seite in Farbe: Unsere kam auf ${at.fits('scan', 1)}. Legen Sie Vorder- und Rückseite eines Ausweises vor dem Scannen auf ein Blatt.`,
      ],
      [
        'Ich habe fünf gescannte Seiten. Was kann ich tun?',
        'Schicken Sie nur die verlangten Seiten, verteilen Sie sie auf zwei Dateien, oder scannen Sie sie neu in Schwarz-Weiß.',
      ],
    ],
    'Mit jeder Seite wird auch ihr Papier gespeichert, und das braucht mehr Platz als die Wörter.',
    `Bilder sinken nie unter ${at.dpi('scan', 2)} dpi. Ein langer Scan kann also über der Grenze bleiben.`,
  );
}

function at300kb(): OwnText {
  const at = documentsAt('de', '300kb');
  return textOf(
    '300 KB',
    'Ein Formular nimmt nur 300 KB an? So klein wird Ihre PDF hier, und ein bis zwei gescannte Seiten bleiben meist gut lesbar. Kostenlos.',
    [
      `Briefe, Verträge und Berichte passen unverändert: 50 Seiten brauchten ${at.fits('typed', 50)}. 200 Seiten blieben bei ${at.misses('typed', 200)}.`,
      `Eine Seite sieht mit ${at.dpi('scan', 1)} dpi fast aus wie auf Papier, zwei teilen sich den Platz mit ${at.dpi('scan', 2)}. Die Grenze liegt bei etwa ${at.most('scan')} Seiten.`,
      `Zwei Fotos behalten ${at.dpi('photos', 2)} dpi, fünf ${at.dpi('photos', 5)}. Zehn sind mit ${at.misses('photos', 10)} zu viel.`,
    ],
    { text: 'Fünf gescannte Seiten passen in die nächste Größe: {page}', variant: '500kb' },
    [
      [
        'Warum liegt mein Ergebnis weit unter 300 KB?',
        `Die Bildqualität sinkt in festen Schritten, und Sie bekommen den besten, der passt. Unsere fünf Fotos endeten bei ${at.fits('photos', 5)}, denn eine Stufe besser war zu groß.`,
      ],
      [
        'Schicke ich zwei gescannte Seiten in einer Datei?',
        `Zwei Dateien sind schärfer. Allein behielt unsere Seite ${at.dpi('scan', 1)} dpi, zusammen mit einer zweiten jede nur ${at.dpi('scan', 2)}.`,
      ],
    ],
    '300 KB sind eine Obergrenze, kein Ziel.',
    `Fünf gescannte Seiten lagen mit ${at.misses('scan', 5)} darüber. Lassen Sie also weg, was niemand braucht.`,
  );
}

function at500kb(): OwnText {
  const at = documentsAt('de', '500kb');
  return textOf(
    '500 KB',
    'Machen Sie eine PDF höchstens 500 KB groß, für eine Bewerbung mit einigen gescannten Seiten. Sie bekommen die beste Qualität, die passt. Kostenlos.',
    [
      `Ein ganzes Buch passt. Unsere 200 Seiten hatten samt Schriften ${at.fits('typed', 200)} und blieben unverändert.`,
      `Eine Seite behält ${at.dpi('scan', 1)} dpi, zwei behalten ${at.dpi('scan', 2)}. Für fünf reicht es nur zu ${at.dpi('scan', 5)}, und zehn hatten noch ${at.misses('scan', 10)}.`,
      `Fünf Fotos füllen den Platz mit ${at.dpi('photos', 5)} dpi. Zehn passen mit ${at.dpi('photos', 10)}, gut zum Ansehen, nicht zum Drucken.`,
    ],
    { text: 'Für zehn gescannte Seiten nehmen Sie diese Größe: {page}', variant: '1mb' },
    [
      [
        'Kann ich einen Scan danach noch drucken?',
        `Eine einzelne Seite schon: Bei ${at.dpi('scan', 1)} dpi haben Buchstaben auf Papier saubere Kanten. Fünf Seiten wirken im Druck verschwommen, behalten Sie also das Original.`,
      ],
      [
        'Wie viele Seiten eines Vertrags passen in 500 KB?',
        `200, wenn er aus einer Textverarbeitung stammt, aber nur etwa ${at.most('scan')}, wenn er in Farbe gescannt ist.`,
      ],
    ],
    'Bei einem unterschriebenen Vertrag behalten Sie die getippte Datei und scannen nur die Seite mit der Unterschrift. Das spart am meisten.',
    `Zwei gescannte Seiten mit ${at.dpi('scan', 2)} dpi lassen sich am Bildschirm gut lesen.`,
  );
}

function at1mb(): OwnText {
  const at = documentsAt('de', '1mb');
  return textOf(
    '1 MB',
    'Für mehrere Dokumente in einem: Komprimieren Sie eine PDF auf höchstens 1 MB. Etwa fünf gescannte Seiten bleiben am Bildschirm meist klar. Kostenlos.',
    [
      `Selten ein Problem: 200 Seiten brauchten weniger als die Hälfte. Erst 1.000 Seiten reiner Text lagen mit ${at.misses('typed', 1000)} darüber.`,
      `Eine Seite behält ${at.dpi('scan', 1)} dpi, fünf behalten ${at.dpi('scan', 5)} und sind am Bildschirm klar, zehn werden mit ${at.dpi('scan', 10)} unscharf. Zwanzig endeten bei ${at.misses('scan', 20)}.`,
      `Fünf Fotos mit ${at.dpi('photos', 5)} dpi, zehn mit ${at.dpi('photos', 10)} oder zwanzig mit ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Mehr als zehn gescannte Seiten? In die nächste Größe passen zwanzig: {page}',
      variant: '2mb',
    },
    [
      [
        'Wie kann eine Datei so stark schrumpfen?',
        `Scanner speichern mehr, als man sieht. Unsere zehn gescannten Seiten gingen von ${at.before('scan', 10)} auf ${at.fits('scan', 10)}, als ihre Bilder von ${scanDpi} auf ${at.dpi('scan', 10)} dpi sanken.`,
      ],
      [
        'Passen mehrere Dokumente in eine Datei mit 1 MB?',
        'Ja. Etwa fünf gescannte Seiten passen gut. Geht es auf zehn zu, leidet kleine Schrift.',
      ],
    ],
    'Nehmen Sie getippte Dokumente aus der Originaldatei, nicht als eingescannten Ausdruck. Sie brauchen fast nichts und lassen mehr für die Scans übrig.',
  );
}

function at2mb(): OwnText {
  const at = documentsAt('de', '2mb');
  return textOf(
    '2 MB',
    'Höchstens 2 MB für Ihre PDF, wenn ein Portal die Größe begrenzt. Kurze Scans reichen danach meist noch zum Drucken. Kostenlos und ohne Hochladen.',
    [
      `Fast alle passen unverändert. 200 Seiten brauchten ${at.fits('typed', 200)}, und nur 1.000 Seiten lagen mit ${at.misses('typed', 1000)} knapp darüber.`,
      `Eine Seite passt genau so, wie sie gescannt wurde. Fünf behalten ${at.dpi('scan', 5)} dpi, zehn ${at.dpi('scan', 10)} und zwanzig ${at.dpi('scan', 20)}.`,
      `Ein Foto behält ${at.dpi('photos', 1)} dpi, genug für einen guten Druck. Fünf behalten ${at.dpi('photos', 5)}, zehn ${at.dpi('photos', 10)} und zwanzig ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Sollen zehn gescannte Seiten sauber bleiben, erlauben Sie etwas mehr: {page}',
      variant: '3mb',
    },
    [
      [
        'Verliert mein Scan bei 2 MB an Qualität?',
        `Nicht, wenn er schon darunter liegt: Unsere einzelne Seite hatte ${at.before('scan', 1)} und blieb unverändert. Fünf Seiten sinken auf ${at.dpi('scan', 5)} dpi und lassen sich noch gut drucken.`,
      ],
      [
        'Wie viele gescannte Seiten passen in 2 MB?',
        `Etwa ${at.most('scan')} in Farbe, in der niedrigsten Auflösung. Bei weniger Seiten behält jede mehr Details.`,
      ],
    ],
    'Teilen Sie einen langen Scan in zwei PDF-Dateien und schicken Sie beide. So behält jede Seite mehr Details.',
  );
}

function at3mb(): OwnText {
  const at = documentsAt('de', '3mb');
  const less = documentsAt('de', '2mb');
  return textOf(
    '3 MB',
    'Bis zu 3 MB für Ihre PDF: Das eignet sich für Scans mit etwa zehn Seiten. Kleine Schrift bleibt meist lesbar. Kostenlos, und nichts wird hochgeladen.',
    [
      `Praktisch keine Grenze: Selbst 1.000 Seiten Text brauchten mit ${at.fits('typed', 1000)} keine Komprimierung.`,
      `Für kleine Schrift genügen die ${at.dpi('scan', 10)} dpi, die zehn Seiten bekommen. Bei zwanzig sind es ${at.dpi('scan', 20)}, bei fünf ${at.dpi('scan', 5)}.`,
      `Mit ${at.dpi('photos', 5)} dpi bei fünf Fotos und ${at.dpi('photos', 10)} bei zehn sehen sie am Bildschirm und auf Papier gut aus. Für zwanzig reicht es zu ${at.dpi('photos', 20)}.`,
    ],
    { text: 'Zwanzig gescannte Seiten behalten hier viel mehr Details: {page}', variant: '5mb' },
    [
      [
        'Lohnen sich 3 MB gegenüber 2 MB?',
        `Bei zehn Seiten ja: Scans stiegen von ${less.dpi('scan', 10)} auf ${at.dpi('scan', 10)} dpi, Fotos von ${less.dpi('photos', 10)} auf ${at.dpi('photos', 10)}. Fünf gescannte Seiten sahen in beiden gleich aus.`,
      ],
      [
        'Wie viele gescannte Blätter passen in 3 MB?',
        `Zwanzig in Farbe kamen auf ${at.fits('scan', 20)}. Die Grenze liegt bei etwa ${at.most('scan')}, dort wird Text unscharf.`,
      ],
    ],
    'Sie scannen beidseitig? Lassen Sie leere Rückseiten weg, denn jede zählt als ganze Seite.',
  );
}

function at5mb(): OwnText {
  const at = documentsAt('de', '5mb');
  return textOf(
    '5 MB',
    'Unter 5 MB lässt sich eine PDF gut mailen oder in ein Portal laden. Zehn gescannte Seiten sehen danach meist fast gleich aus. Kostenlos, ohne Anmeldung.',
    [
      'Nichts zu tun: 1.000 Seiten Text füllten weniger als die Hälfte. Ist eine getippte Datei größer, enthält sie Bilder.',
      `Fünf Seiten behalten ${at.dpi('scan', 5)} dpi, zehn ${at.dpi('scan', 10)} und zwanzig ${at.dpi('scan', 20)}. Alle sind gut lesbar, und bis zu zehn lassen sich gut drucken.`,
      `Zehn Fotos behalten ${at.dpi('photos', 10)} dpi, genug für ein gedrucktes Album. Zwanzig behalten ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Für einen dicken Stapel Scans oder ein großes Album brauchen Sie mehr Platz: {page}',
      variant: '10mb',
    },
    [
      [
        'Merkt jemand, dass die Datei komprimiert wurde?',
        `Bis zehn gescannte Seiten kaum: ${at.dpi('scan', 10)} dpi sind so viel, wie die meisten Bildschirme zeigen. Vergrößern Sie bei längeren Dateien die kleinste Schrift und prüfen Sie sie.`,
      ],
      [
        'Meine Datei hat noch immer mehr als 5 MB. Und jetzt?',
        `Wahrscheinlich hat sie mehr als ${at.most('scan')} gescannte Seiten, oder viele Zeichnungen und Schriften, die nicht schrumpfen. Teilen Sie die PDF nach Dateigröße.`,
      ],
    ],
    'Vor dem Herunterladen können Sie die erste Seite vorher und nachher nebeneinander vergleichen.',
  );
}

function at10mb(): OwnText {
  const at = documentsAt('de', '10mb');
  const less = documentsAt('de', '5mb');
  return textOf(
    '10 MB',
    'Lange Scans und Fotoalben sind oft zu groß zum Verschicken. Bringen Sie die PDF auf höchstens 10 MB, in der besten Qualität, die passt. Kostenlos.',
    [
      'Text allein wird nie so groß. Eine getippte Datei über 10 MB steckt voller Bilder, und die lassen sich verkleinern.',
      `Zehn Seiten mit ${at.dpi('scan', 10)} dpi sind vom Original kaum zu unterscheiden, dreißig behalten gut lesbare ${at.dpi('scan', 30)}. Die Grenze liegt bei etwa ${at.most('scan')} Seiten.`,
      `Zehn Fotos behalten ${at.dpi('photos', 10)} dpi. Dreißig gingen von ${at.before('photos', 30)} auf unter 10 MB, mit ${at.dpi('photos', 30)} dpi.`,
    ],
    { text: 'Ihre Grenze liegt höher? Auf der Hauptseite geben Sie jede Größe ein: {page}' },
    [
      [
        'Warum wird mein Anhang abgelehnt, obwohl er unter 10 MB hat?',
        'Eine E-Mail macht Anhänge unterwegs größer. Eine Datei knapp unter der Grenze kann also darüber landen. Bleiben Sie am besten unter 5 MB.',
      ],
      [
        'Soll ich die 10 MB ausnutzen, wenn ich darf?',
        `Ja, wenn es auf Qualität ankommt: Zehn gescannte Seiten behielten hier ${at.dpi('scan', 10)} dpi und bei 5 MB ${less.dpi('scan', 10)}. Am Smartphone sehen sie gleich aus, und die kleinere Datei ist schneller da.`,
      ],
    ],
    'Ein sehr langes Dokument teilen Sie besser nach Dateigröße. So bleibt mehr erhalten, als wenn alles in eine Datei muss.',
  );
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, OwnText>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
