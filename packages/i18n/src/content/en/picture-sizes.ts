import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from '../measured/index.ts';
import type { Details } from '../types.ts';

type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const photo = photoText('en');
const note = `Measured on two test photos of ${photo.megapixels} megapixels (${photo.pixels}). JPG quality runs from 1 to 100.`;

const uploaded = {
  question: 'Is my image uploaded?',
  answer: "No. It's resized on your device.",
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
    heading: `What ${size} leaves of a phone photo`,
    note: note,
    items: [
      { name: 'A detailed photo', text: busy },
      { name: 'A calm one, like a portrait', text: calm },
      { name: 'Good for', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploaded],
  goodToKnow,
});

function at20kb(): OwnText {
  const at = picturesAt('en', '20kb');
  return textOf(
    '20 KB',
    'Resize images to 20 KB or less, for a signature or a small photo in a form. Get the best quality that fits. Free, no sign-up, nothing uploaded.',
    [
      `It shrank to ${at.pixels('busy')} pixels at quality ${at.quality('busy')}. Leaves and hair run together.`,
      `A plain background left room for ${at.pixels('calm')} pixels at quality ${at.quality('calm')}.`,
      "A small photo beside a name, or a signature. Faces are recognisable, but writing in the photo isn't readable.",
    ],
    { text: 'If the form allows it, use more than twice the space: {page}', variant: '50kb' },
    [
      [
        'Why does my image look blocky at 20 KB?',
        'Very few bytes have to cover the whole image. Crop to the face or the signature first, so they all go to the part that counts.',
      ],
      [
        'Can I send a photo of a document in 20 KB?',
        'Not one that can be read. A single line works, such as a signature or a number, if you crop closely around it.',
      ],
    ],
    'A plain wall behind a person helps: it takes little space and leaves more for the face.',
    'Photograph a signature in good light, with dark ink on white paper.',
    'On a large monitor, an image this size fills only a small corner.',
  );
}

function at50kb(): OwnText {
  const at = picturesAt('en', '50kb');
  return textOf(
    '50 KB',
    'Resize a photo to 50 KB or less, for a portrait in a form or a profile. You compress the image only as far as needed. Free, nothing uploaded.',
    [
      `It kept ${at.pixels('busy')} pixels at quality ${at.quality('busy')}: recognisable, but without fine texture.`,
      `It kept ${at.pixels('calm')} pixels at quality ${at.quality('calm')}, and the face stayed the clearest part.`,
      'A portrait in a form or a profile, shown about as large as a stamp or a card. It looks soft when enlarged.',
    ],
    {
      text: 'For a photo that people will open and look at, go one step up: {page}',
      variant: '100kb',
    },
    [
      [
        'My form asks for 50 KB and for exact pixels. Can I set both?',
        `Yes. Fewer pixels than ${at.pixels('busy')} even look better, because each one gets more of the 50 KB. If you ask for many more, you may get fewer than you entered.`,
      ],
      [
        'JPG or PNG for 50 KB?',
        'JPG for any photo. A PNG can only shrink by losing pixels, and very few would be left. Use PNG for a simple logo.',
      ],
    ],
    'Small lettering, such as a name on a badge, is lost at this size.',
    'Crop the photo to head and shoulders first, and the face keeps more detail.',
  );
}

function at100kb(): OwnText {
  const at = picturesAt('en', '100kb');
  return textOf(
    '100 KB',
    'Compress an image to 100 KB or less, for an application or a message. Faces usually stay clear, and you compare before you save. Free, nothing uploaded.',
    [
      `It came down to ${at.pixels('busy')} pixels at quality ${at.quality('busy')}. Up close, branches and bricks blur together.`,
      `It came down to ${at.pixels('calm')} pixels at quality ${at.quality('calm')}, both larger and cleaner.`,
      "Portraits in applications, images in a message, small images on a web page. Large letters on a sign are readable, a page of text isn't.",
    ],
    { text: 'To make a photographed page readable, take the next size: {page}', variant: '200kb' },
    [
      [
        'Why do two photos end up with different pixel sizes?',
        `Detail takes space. A tree changes from pixel to pixel, a wall doesn't. So our calm photo kept ${at.pixels('calm')} pixels and the detailed one ${at.pixels('busy')}.`,
      ],
      [
        'Is a sharp small image better than a soft large one?',
        'For faces, usually. Enter a smaller size in pixels next to the 100 KB limit, and the image comes out sharper.',
      ],
    ],
    "Quality is lowered first. Pixels are removed only when that isn't enough.",
    'Blurred backgrounds, as in portrait mode, leave more room for the face.',
  );
}

function at200kb(): OwnText {
  const at = picturesAt('en', '200kb');
  const more = picturesAt('en', '500kb');
  return textOf(
    '200 KB',
    'Reduce an image to 200 KB or less, for a website or a photo of one document page. Get the best quality that fits. Free, and nothing is uploaded.',
    [
      `${at.pixels('busy')} pixels were left at quality ${at.quality('busy')}. On a phone it looks much like the original.`,
      `${at.pixels('calm')} pixels were left at quality ${at.quality('calm')}, more than many laptop screens show.`,
      'Images for a website or a listing, and a photo of one page that fills the frame. Normal print is then readable.',
    ],
    { text: 'If you can send more, the image gains a lot: {page}', variant: '500kb' },
    [
      [
        'How do I photograph a document so 200 KB is enough?',
        'Hold the phone straight above the page, fill the frame with it, and use daylight. A table and shadows around it waste space that the letters need.',
      ],
      [
        'My limit is 500 KB. Is 200 KB safer?',
        `No, you only lose detail: the same photo kept ${more.pixels('busy')} pixels at 500 KB and ${at.pixels('busy')} here. The result never goes over the limit.`,
      ],
    ],
    'For more than one page, make a PDF instead of sending several photos.',
    'Websites load faster with images of this size than with full phone photos.',
  );
}

function at500kb(): OwnText {
  const at = picturesAt('en', '500kb');
  return textOf(
    '500 KB',
    'Compress a photo to 500 KB or less, a size that suits a full screen. Get the best quality that fits. Free, no sign-up, and nothing is uploaded.',
    [
      `The result has ${at.pixels('busy')} pixels at quality ${at.quality('busy')}. You have to look closely at grass or fabric to see a difference.`,
      `The result has ${at.pixels('calm')} pixels at quality ${at.quality('calm')}, three quarters of the original width.`,
      'Full-screen viewing on a computer, photos of documents with small print, and small prints on paper.',
    ],
    {
      text: 'To keep a calm photo at its full pixel size, double the limit: {page}',
      variant: '1mb',
    },
    [
      [
        'Why do I get fewer pixels, and not just lower quality?',
        `Below a quality of about ${at.quality('busy')}, everyone notices blocks and coloured edges. Slightly fewer pixels go unnoticed until you enlarge the image.`,
      ],
      [
        'Should I crop before or after?',
        'Before. Crop the original first, then bring the result to 500 KB. The whole limit then goes to the part you want to show.',
      ],
    ],
    'You can still cut out half of the width later and have enough for a web page.',
    'Many messengers shrink photos when you send them. Send yours as a file to keep it as it is.',
  );
}

function at1mb(): OwnText {
  const at = picturesAt('en', '1mb');
  // The words below say that this photograph keeps all of its pixels.
  if (!at.keepsPixels('calm') || at.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return textOf(
    '1 MB',
    'Reduce a photo to 1 MB or less. It usually keeps most of its pixels, enough for common print sizes. Free, no sign-up, and nothing is uploaded.',
    [
      `It lost about a tenth of its width and height, to ${at.pixels('busy')} pixels at quality ${at.quality('busy')}.`,
      `It kept all of its ${at.pixels('calm')} pixels. Only the quality went down, to ${at.quality('calm')}.`,
      'Photo prints in common sizes, presentations, and archives where you keep the original elsewhere.',
    ],
    { text: 'To keep every pixel of a detailed photo too: {page}', variant: '2mb' },
    [
      [
        'Is a 1 MB photo good enough to print?',
        `Yes, for an album or a frame on a desk: even our detailed photo kept ${at.pixels('busy')} pixels. For a poster, send the original.`,
      ],
      [
        'Does it matter which phone took the photo?',
        "Only a little. More megapixels means more to remove, so the results end up close. What's in the photo matters more.",
      ],
    ],
    'A quiet scene, such as snow, keeps more pixels than a crowded market.',
    'Sending several photos by email? Ten of these make about 10 MB.',
  );
}

function at2mb(): OwnText {
  const at = picturesAt('en', '2mb');
  if (!at.keepsPixels('calm') || !at.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return textOf(
    '2 MB',
    'Shrink an image to 2 MB or less. At normal size you usually see no difference, and phone photos keep their pixels. Free, and nothing is uploaded.',
    [
      `It kept every pixel. The file went from ${at.before('busy')} to ${at.size('busy')} through quality alone, now ${at.quality('busy')}.`,
      `It kept every pixel too, at quality ${at.quality('calm')}. The original was ${at.before('calm')}.`,
      'Nearly everything the original is good for: large prints, cropping later, or handing it to a designer.',
    ],
    { text: 'For any other limit, enter it on the main page: {page}' },
    [
      [
        'Can anyone tell a 2 MB photo from the original?',
        `Side by side and enlarged, perhaps, in fine patterns. At normal size, no: at quality ${at.quality('busy')} the changes are too small to see.`,
      ],
      [
        'My image is already below 2 MB. Do I need this?',
        'No, send it as it is. Saving it again as a JPG can even make it larger, though never above 2 MB.',
      ],
    ],
    'Need to remove the location and date? That happens here too, whatever size your image had before.',
    'Choose JPG for photos. As a PNG, a phone photo would have to lose pixels to fit.',
  );
}

/** The page for an exact size in pixels. */
function at480x640(): OwnText {
  const at = picturesAt('en', '480x640');
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    description:
      'Resize your image to 480 x 640 pixels, and either show all of it or fill the whole size. Free, no sign-up, and your image is never uploaded.',
    details: {
      heading: 'What happens to your photo at 480 x 640',
      note: note,
      items: [
        {
          name: 'An upright phone photo',
          text: 'Most phones take photos in this shape, so nothing is cut off or added.',
        },
        {
          name: 'A photo taken sideways',
          text: `“Show the whole image” leaves it ${height} pixels high, with white above and below. “Fill the size” keeps the middle ${width}% of the width.`,
        },
        {
          name: 'File size',
          text: `Our photos came to ${at.size('busy')} and ${at.size('calm')} at quality ${at.quality('busy')}.`,
        },
      ],
      next: { text: 'For any other width and height, enter them on the main page: {page}' },
    },
    faq: [
      {
        question: 'Is 480 x 640 upright or sideways?',
        answer:
          'Upright: 480 pixels wide and 640 high. If your form wants it sideways, swap the two numbers.',
      },
      {
        question: 'My form also limits the file size. How do I set both?',
        answer:
          'Enter the limit under “Maximum size (KB)”. The image keeps 480 by 640 pixels unless the limit is very low. The result shows its size.',
      },
      {
        question: 'My image is smaller than that. Will it get sharper?',
        answer: "No. It's stretched, which adds pixels but no detail. Look for a larger version.",
      },
      uploaded,
    ],
    goodToKnow: [
      'Rules for photos on official forms differ, so check what yours asks for besides the size.',
      'Choose PNG if the space around the image should be transparent instead of white.',
      'Location, date and camera details are removed.',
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
