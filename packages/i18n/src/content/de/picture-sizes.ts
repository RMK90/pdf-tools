import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from '../measured/index.ts';
import type { Details } from '../types.ts';

type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const photo = photoText('de');
const note = `Gemessen an zwei Testfotos mit ${photo.megapixels} Megapixeln (${photo.pixels}). Die JPG-Qualität reicht von 1 bis 100.`;

const uploaded = {
  question: 'Wird mein Bild hochgeladen?',
  answer: 'Nein. Es wird auf Ihrem Gerät geändert.',
};

const textOf = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `Was ${size} von einem Handyfoto übrig lassen`,
    note,
    items: [
      { name: 'Ein Foto mit vielen Einzelheiten', text: busy },
      { name: 'Ein ruhiges, etwa ein Porträt', text: calm },
      { name: 'Geeignet für', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploaded],
  goodToKnow,
});

function at20kb(): OwnText {
  const at = picturesAt('de', '20kb');
  return textOf(
    '20 KB',
    'Nur 20 KB sind erlaubt? Komprimieren Sie ein Bild so weit, etwa eine Unterschrift oder ein kleines Foto für ein Formular. Kostenlos, ohne Hochladen.',
    [
      `Es schrumpfte auf ${at.pixels('busy')} Pixel mit Qualität ${at.quality('busy')}, etwa ein Zehntel der ursprünglichen Breite.`,
      `Weniger Einzelheiten ließen Platz für ${at.pixels('calm')} Pixel mit Qualität ${at.quality('calm')}.`,
      'Ein kleines Foto neben einem Namen, oder eine Unterschrift. Gesichter erkennt man, Schrift im Foto lässt sich nicht lesen.',
    ],
    {
      text: 'Wenn das Formular es erlaubt, nehmen Sie mehr als das Doppelte: {page}',
      variant: '50kb',
    },
    [
      [
        'Warum sieht mein Bild bei 20 KB klotzig aus?',
        'Sehr wenige Byte müssen für das ganze Bild reichen. Schneiden Sie es vorher auf Gesicht oder Unterschrift zu, dann kommen alle dem Teil zugute, der zählt.',
      ],
      [
        'Kann ich ein Dokument als Foto mit 20 KB schicken?',
        'Keines, das man lesen kann. Eine einzelne Zeile geht, etwa eine Unterschrift oder eine Nummer, wenn Sie eng zuschneiden.',
      ],
    ],
    'Eine glatte Wand hinter der Person hilft: Sie braucht wenig Platz und lässt mehr für das Gesicht.',
    'Fotografieren Sie eine Unterschrift bei gutem Licht, mit dunkler Tinte auf weißem Papier.',
    'Auf einem großen Monitor füllt ein solches Bild nur eine kleine Ecke.',
  );
}

function at50kb(): OwnText {
  const at = picturesAt('de', '50kb');
  return textOf(
    '50 KB',
    'Verkleinern Sie ein Foto auf höchstens 50 KB, für das Porträt in einem Formular oder Profil. Es wird nur so weit komprimiert wie nötig. Kostenlos.',
    [
      `Es behielt ${at.pixels('busy')} Pixel mit Qualität ${at.quality('busy')}: erkennbar, aber ohne feine Strukturen.`,
      `Es behielt ${at.pixels('calm')} Pixel mit Qualität ${at.quality('calm')}, etwa ein Fünftel der ursprünglichen Breite.`,
      'Ein Porträt in einem Formular oder Profil, etwa so groß wie eine Briefmarke oder Karte. Vergrößert wirkt es weich.',
    ],
    {
      text: 'Für ein Foto, das man öffnet und ansieht, gehen Sie eine Stufe höher: {page}',
      variant: '100kb',
    },
    [
      [
        'Mein Formular verlangt 50 KB und genaue Pixel. Geht beides?',
        `Ja. Weniger Pixel als ${at.pixels('busy')} sehen sogar besser aus, weil jeder mehr von den 50 KB bekommt. Verlangen Sie viel mehr, bekommen Sie vielleicht weniger als eingegeben.`,
      ],
      [
        'JPG oder PNG bei 50 KB?',
        'JPG für jedes Foto. Ein PNG wird nur kleiner, wenn es Pixel verliert, und es blieben sehr wenige. PNG ist gut für ein schlichtes Logo.',
      ],
    ],
    'Kleine Schrift, etwa der Name auf einem Schild, geht bei dieser Größe verloren.',
    'Schneiden Sie das Foto vorher auf Kopf und Schultern zu, dann behält das Gesicht mehr Einzelheiten.',
  );
}

function at100kb(): OwnText {
  const at = picturesAt('de', '100kb');
  return textOf(
    '100 KB',
    'Bringen Sie ein Bild auf höchstens 100 KB, für eine Bewerbung oder Nachricht. Gesichter bleiben meist klar, und Sie vergleichen vor dem Speichern.',
    [
      `Es sank auf ${at.pixels('busy')} Pixel mit Qualität ${at.quality('busy')}, weniger als ein Viertel der ursprünglichen Breite.`,
      `Es sank auf ${at.pixels('calm')} Pixel mit Qualität ${at.quality('calm')}, größer und sauberer.`,
      'Porträts in Bewerbungen, Bilder in einer Nachricht, kleine Bilder auf einer Website. Große Buchstaben auf einem Schild sind lesbar, eine Seite Text nicht.',
    ],
    {
      text: 'Damit eine fotografierte Seite lesbar wird, nehmen Sie die nächste Größe: {page}',
      variant: '200kb',
    },
    [
      [
        'Warum haben zwei Fotos am Ende verschieden viele Pixel?',
        `Einzelheiten brauchen Platz. Ein feines Muster ändert sich von Pixel zu Pixel, eine glatte Fläche nicht. Unser ruhiges Foto behielt daher ${at.pixels('calm')} Pixel, das andere ${at.pixels('busy')}.`,
      ],
      [
        'Ist ein kleines scharfes Bild besser als ein großes weiches?',
        'Bei Gesichtern meist ja. Geben Sie neben der Grenze von 100 KB ein kleineres Maß in Pixeln ein, dann wird das Bild schärfer.',
      ],
    ],
    'Zuerst sinkt die Qualität. Pixel fallen nur weg, wenn das nicht reicht.',
    'Ein unscharfer Hintergrund, wie im Porträtmodus, lässt mehr Platz für das Gesicht.',
  );
}

function at200kb(): OwnText {
  const at = picturesAt('de', '200kb');
  const more = picturesAt('de', '500kb');
  return textOf(
    '200 KB',
    'Reduzieren Sie ein Bild auf höchstens 200 KB, für eine Website oder das Foto einer Dokumentseite. In der besten Qualität, die passt. Ohne Anmeldung.',
    [
      `Übrig blieben ${at.pixels('busy')} Pixel mit Qualität ${at.quality('busy')}. Am Smartphone sieht es dem Original sehr ähnlich.`,
      `Übrig blieben ${at.pixels('calm')} Pixel mit Qualität ${at.quality('calm')}, mehr als viele Laptops zeigen.`,
      'Bilder für eine Website oder ein Inserat, und das Foto einer Seite, die das Bild ausfüllt. Normale Schrift ist dann lesbar.',
    ],
    { text: 'Dürfen Sie mehr schicken, gewinnt das Bild viel: {page}', variant: '500kb' },
    [
      [
        'Wie fotografiere ich ein Dokument, damit 200 KB genügen?',
        'Halten Sie das Smartphone gerade über die Seite, füllen Sie das Bild damit aus und nutzen Sie Tageslicht. Tisch und Schatten verbrauchen Platz, den die Buchstaben brauchen.',
      ],
      [
        'Erlaubt sind 500 KB. Sind 200 KB sicherer?',
        `Nein, Sie verlieren nur Einzelheiten: Dasselbe Foto behielt bei 500 KB ${more.pixels('busy')} Pixel und hier ${at.pixels('busy')}. Das Ergebnis liegt nie über der Grenze.`,
      ],
    ],
    'Bei mehreren Seiten machen Sie eine PDF, statt mehrere Fotos zu schicken.',
    'Websites laden mit Bildern dieser Größe schneller als mit ganzen Handyfotos.',
  );
}

function at500kb(): OwnText {
  const at = picturesAt('de', '500kb');
  return textOf(
    '500 KB',
    'Ein Foto mit höchstens 500 KB eignet sich, um es im Vollbild anzusehen. Sie bekommen die beste Qualität, die passt. Kostenlos und ohne Hochladen.',
    [
      `Das Ergebnis hat ${at.pixels('busy')} Pixel mit Qualität ${at.quality('busy')}, etwa drei Fünftel der ursprünglichen Breite.`,
      `Das Ergebnis hat ${at.pixels('calm')} Pixel mit Qualität ${at.quality('calm')}, drei Viertel der ursprünglichen Breite.`,
      'Vollbild am Computer, Fotos von Dokumenten mit kleiner Schrift und kleine Abzüge auf Papier.',
    ],
    {
      text: 'Damit ein ruhiges Foto alle Pixel behält, verdoppeln Sie die Grenze: {page}',
      variant: '1mb',
    },
    [
      [
        'Warum bekomme ich weniger Pixel und nicht nur geringere Qualität?',
        `Unter einer Qualität von etwa ${at.quality('busy')} sieht jeder Klötzchen und farbige Kanten. Etwas weniger Pixel fallen erst auf, wenn Sie vergrößern.`,
      ],
      [
        'Schneide ich vorher oder nachher zu?',
        'Vorher. Schneiden Sie erst das Original zu und bringen Sie das Ergebnis dann auf 500 KB. So kommt die ganze Grenze dem Teil zugute, den Sie zeigen möchten.',
      ],
    ],
    'Sie können später noch die halbe Breite abschneiden und haben genug für eine Website.',
    'Viele Messenger verkleinern Fotos beim Senden. Schicken Sie Ihres als Datei, damit es bleibt, wie es ist.',
  );
}

function at1mb(): OwnText {
  const at = picturesAt('de', '1mb');
  // The words below say that this photograph keeps all of its pixels.
  if (!at.keepsPixels('calm') || at.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return textOf(
    '1 MB',
    'Mit höchstens 1 MB behält ein Foto meist fast alle Pixel, genug für Abzüge in üblichen Formaten. Kostenlos, ohne Anmeldung, und nichts wird hochgeladen.',
    [
      `Es verlor etwa ein Zehntel an Breite und Höhe und hat ${at.pixels('busy')} Pixel mit Qualität ${at.quality('busy')}.`,
      `Es behielt alle ${at.pixels('calm')} Pixel. Nur die Qualität sank, auf ${at.quality('calm')}.`,
      'Abzüge in üblichen Formaten, Präsentationen, und Archive, wenn das Original anderswo liegt.',
    ],
    {
      text: 'Damit auch ein Foto mit vielen Einzelheiten jeden Pixel behält: {page}',
      variant: '2mb',
    },
    [
      [
        'Kann ich ein Foto mit 1 MB gut drucken?',
        `Ja, für ein Album oder einen Rahmen auf dem Tisch: Selbst das Foto mit vielen Einzelheiten behielt ${at.pixels('busy')} Pixel. Für ein Poster schicken Sie das Original.`,
      ],
      [
        'Kommt es darauf an, mit welchem Smartphone es gemacht ist?',
        'Nur ein wenig. Mehr Megapixel heißt, dass mehr wegfällt, die Ergebnisse liegen also nah beieinander. Wichtiger ist, was auf dem Foto zu sehen ist.',
      ],
    ],
    'Ein Foto mit großen glatten Flächen behält mehr Pixel als eines voller kleiner Formen.',
    'Mehrere Fotos per E-Mail? Zehn davon ergeben zusammen etwa 10 MB.',
  );
}

function at2mb(): OwnText {
  const at = picturesAt('de', '2mb');
  if (!at.keepsPixels('calm') || !at.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return textOf(
    '2 MB',
    'Unter 2 MB behalten Handyfotos meist alle Pixel, und bei normaler Größe sieht man in der Regel keinen Unterschied. Kostenlos und ohne Hochladen.',
    [
      `Es behielt jeden Pixel. Die Datei sank allein durch die Qualität von ${at.before('busy')} auf ${at.size('busy')}, jetzt mit ${at.quality('busy')}.`,
      `Auch dieses behielt alle, mit Qualität ${at.quality('calm')}. Das Original hatte ${at.before('calm')}.`,
      'Fast alles, was Sie mit dem Original tun würden: große Abzüge, späteres Zuschneiden oder die Weitergabe an eine Druckerei.',
    ],
    { text: 'Eine andere Grenze geben Sie auf der Hauptseite ein: {page}' },
    [
      [
        'Sieht man einem Foto mit 2 MB die Komprimierung an?',
        `Nebeneinander und stark vergrößert vielleicht, bei feinen Mustern. In normaler Größe nicht: Mit Qualität ${at.quality('busy')} sind die Änderungen zu klein.`,
      ],
      [
        'Mein Bild hat schon weniger als 2 MB. Brauche ich das hier?',
        'Nein, schicken Sie es, wie es ist. Neu als JPG gespeichert kann es sogar größer werden, aber nie über 2 MB.',
      ],
    ],
    'Ort und Datum sollen weg? Das geschieht hier auch, egal wie groß Ihr Bild ist.',
    'Nehmen Sie JPG für Fotos. Als PNG müsste ein Handyfoto Pixel verlieren, um hineinzupassen.',
  );
}

/** The page for an exact size in pixels. */
function at480x640(): OwnText {
  const at = picturesAt('de', '480x640');
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    description:
      'Bringen Sie Ihr Bild auf 480 x 640 Pixel: ganz zu sehen oder das Maß ausgefüllt. Kostenlos, ohne Anmeldung, und Ihr Foto bleibt auf Ihrem Gerät.',
    details: {
      heading: 'Was mit Ihrem Foto bei 480 x 640 geschieht',
      note,
      items: [
        {
          name: 'Ein hochkant aufgenommenes Handyfoto',
          text: 'Fast alle Smartphones fotografieren in dieser Form. Es wird also nichts abgeschnitten und nichts hinzugefügt.',
        },
        {
          name: 'Ein quer aufgenommenes Foto',
          text: `„Ganzes Bild zeigen“ macht es ${height} Pixel hoch, mit Weiß darüber und darunter. „Maß ausfüllen“ behält die mittleren ${width} % der Breite.`,
        },
        {
          name: 'Dateigröße',
          text: `Unsere Fotos kamen auf ${at.size('busy')} und ${at.size('calm')}, mit Qualität ${at.quality('busy')}.`,
        },
      ],
      next: { text: 'Andere Breiten und Höhen geben Sie auf der Hauptseite ein: {page}' },
    },
    faq: [
      {
        question: 'Ist 480 x 640 hoch oder quer?',
        answer:
          'Hoch: 480 Pixel breit und 640 Pixel hoch. Wird ein Querformat verlangt, tauschen Sie die beiden Zahlen.',
      },
      {
        question: 'Es gibt auch eine Grenze in KB. Wie gebe ich beides ein?',
        answer:
          'Tragen Sie die Grenze unter „Höchste Dateigröße (KB)“ ein. Das Bild behält 480 mal 640 Pixel, außer die Grenze ist sehr eng. Das Ergebnis zeigt sein Maß.',
      },
      {
        question: 'Mein Bild ist kleiner. Wird es schärfer?',
        answer:
          'Nein. Es wird gestreckt. Das bringt Pixel, aber keine Einzelheiten. Suchen Sie eine größere Fassung.',
      },
      uploaded,
    ],
    goodToKnow: [
      'Vorschriften für Fotos in amtlichen Dokumenten sind verschieden. Prüfen Sie, was außer dem Maß noch verlangt wird.',
      'Nehmen Sie PNG, wenn der Platz um das Bild durchsichtig statt weiß sein soll.',
      'Ort, Datum und Kameradaten werden entfernt.',
    ],
  };
}

/** By the id of the variant. */
export const pictureSizes: Readonly<Record<string, OwnText>> = {
  '20kb': at20kb(),
  '50kb': at50kb(),
  '100kb': at100kb(),
  '200kb': at200kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '480x640': at480x640(),
};
