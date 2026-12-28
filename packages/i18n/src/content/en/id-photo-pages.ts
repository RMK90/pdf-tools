import type { PageContent } from '../types.ts';

/**
 * Pages for ID photos. Rules of their own, see "ID photos" in docs/KEYWORDS.md: they never say that an
 * office takes the result, and every figure is a row that an authority stands behind.
 */
export const idPhotoPages: Readonly<Record<string, PageContent>> = {
  'id-photo': {
    title: 'Crop a photo to passport size - free, no upload',
    description:
      'Passport photo cropper with sizes for {countries} countries and regions: choose the document, place the head between the lines and save. Free, no upload.',
    h1: 'Crop a photo to passport size',
    summary: 'For passports, visas, ID cards and forms, in exact mm or pixels.',
    intro:
      'Choose your country and document, or a plain size such as a 2x2 photo or a 35x45 photo. Move the frame, and the photo is saved at exactly that size.',
    howTo: [
      'Add a photo, then choose the country and the document.',
      'Move the frame until the head sits between the lines.',
      'Click Crop image and download.',
    ],
    keywords: [
      'passport photo cropper',
      'passport size photo size in cm',
      'passport size photo size in pixels',
      '2x2 photo',
      '35x45 photo',
      'id photo',
    ],
    details: {
      isLocal: true,
      heading: 'What passport offices ask for',
      note: 'Read in the documents of each authority in December 2026. “Sizes by country” above the tool leads to all the other countries and regions.',
      items: [
        {
          name: 'United States',
          text: '2 × 2 inches, which makes 600 × 600 pixels. The head measures 25 to 35 mm from the chin to the top.',
        },
        {
          name: 'United Kingdom',
          text: '35 × 45 mm on paper, with a head of 29 to 34 mm. Online, at least 600 × 750 pixels and between 50 KB and 10 MB.',
        },
        {
          name: 'Canada',
          text: '50 × 70 mm with a face of 31 to 36 mm. A photographer has to take it, so a home-made one is only for other uses.',
        },
        {
          name: 'India',
          text: 'Its missions ask for an upload of 630 × 810 pixels on a white background, with the face filling 80 to 85% of the height.',
        },
        {
          name: 'Australia',
          text: '35 × 45 mm is inside its limits, with a face of 32 to 36 mm. The passport office advises against photo apps, so ask there first.',
        },
      ],
      next: {
        text: 'For a visa to the United States, {page} has the numbers for paper and for the online form.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: 'Can I take a passport photo at home?',
        answer:
          'It depends on the country. The UK lets you use your own device. Canada, France and Germany want a photographer or an authorised booth. The office decides, so read its page first.',
      },
      {
        question: 'What is passport size photo size in cm and in pixels?',
        answer:
          'In most countries 3.5 × 4.5 cm, which is 413 × 531 pixels at 300 dpi. In the US it is 2 × 2 inches, or 600 × 600 pixels.',
      },
      {
        question: 'Does the tool make the background white?',
        answer:
          'No, it leaves the background as it is. Stand in front of a plain, light wall, with daylight from the front.',
      },
      {
        question: 'How do I print several passport photos on one sheet?',
        answer:
          'Open “Print sheet” below the result and choose the paper. Photos of 2 × 2 inches fit six on one 4 x 6 print. Print at 100%, without borders, or the size changes.',
      },
      {
        question: 'Is my face uploaded anywhere?',
        answer: 'No. The photo is cropped in your browser and stays on your device.',
      },
    ],
    goodToKnow: [
      'The two lines only show where the head belongs. Nothing in the tool looks at the face.',
      'Sizes from your own form, a file size between two limits and signatures are under “More options”.',
      'The result is a JPG, without the location and camera details of the original.',
    ],
  },
  'us-visa': {
    title: 'US visa photo 2x2 - crop to 600 x 600 px, free',
    description:
      'US visa photo in 2 × 2 inches or 600 × 600 pixels, with lines for the head and a file below 240 KB. Crop your own photo in the browser, free.',
    h1: 'Crop a photo for a US visa (2 x 2 inches)',
    intro:
      'This 2x2 photo converter cuts your photo to 2 × 2 inches for paper, or to 600 × 600 pixels for the DS-160 form. Two lines show how large the head has to be.',
    howTo: [
      'Add a photo with a plain white background.',
      'Place the head between the two lines.',
      'Click Crop image and save the JPG.',
    ],
    keywords: [
      '2x2 photo converter',
      '2x2 photo for passport',
      '2x2 photo for uscis',
      'american visa',
      'ds-160',
    ],
    details: {
      heading: 'The numbers for a US visa photo',
      note: "From the State Department's photo pages and the instructions of USCIS, December 2026.",
      items: [
        {
          name: 'On paper',
          text: '2 × 2 inches, or 51 × 51 mm, which many call 5 × 5 cm. From the chin to the top of the head it is 25 to 35 mm, on a white or off-white background.',
        },
        {
          name: 'Uploaded with the DS-160',
          text: 'A square JPG of 600 × 600 to 1200 × 1200 pixels and at most 240 KB. The head fills 50 to 69% of the height.',
        },
        {
          name: 'For USCIS',
          text: 'A green card application on form I-485 asks for two identical color photos of 2 × 2 inches, printed on thin glossy paper and not retouched.',
        },
      ],
      next: {
        text: 'For another country or document, see {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: 'Will the embassy take a visa photo I made myself?',
        answer:
          'The embassy or consulate decides about each photo. This page only sets the size, the pixels and the file size. It judges neither the face nor the background.',
      },
      {
        question: 'Can I use the same 2x2 photo for passport and for USCIS?',
        answer:
          'The size is the same: 2 × 2 inches with a head of 25 to 35 mm. Each office wants a recent photo, so read how old it may be.',
      },
      {
        question: 'What if the visa form refuses the upload?',
        answer:
          'Choose “Visa, online upload” as the document. The photo is then saved at 600 × 600 pixels and at most 240 KB.',
      },
      {
        question: 'Is my visa photo uploaded to this site?',
        answer: 'No. Your browser does the work, and the photo stays on your device.',
      },
    ],
    goodToKnow: [
      'A photo that is smaller than 600 pixels has to be enlarged, and looks soft. Use the original from your camera.',
      'Turn off the beauty filter of your phone: retouched photos are not wanted.',
      'For paper, “Print sheet” below the result puts six on one 4 x 6 print. Print it at 100%, without borders.',
    ],
  },
  'dv-lottery': {
    title: 'DV lottery photo 600x600 - crop and size it, free',
    description:
      'DV lottery photo tool: crop your photo to a square of 600 × 600 pixels and keep the JPG below 240 KB, ready for the entry form. Free, no upload.',
    h1: 'Crop a photo for the DV lottery (600 x 600 px)',
    intro:
      'The entry form of the Diversity Visa takes one square JPG for each person. Add a photo, move the frame, and save it at the right pixels and file size.',
    howTo: [
      'Add a recent photo of one person.',
      'Move the frame so that the face is in the middle.',
      'Click Crop image. The file is ready for the entry form.',
    ],
    keywords: [
      'dv lottery photo size',
      'dv lottery photo tool',
      'dv lottery photo requirements',
      'green card photo size',
      'diversity visa',
    ],
    details: {
      heading: 'DV lottery photo requirements in numbers',
      note: 'From the photo page of the State Department, read in December 2026.',
      items: [
        {
          name: 'DV lottery photo size',
          text: 'Exactly square, 600 × 600 pixels. The tool sets this for you, whatever the size of your original.',
        },
        {
          name: 'File',
          text: 'A JPEG of at most 240 KB. If your photo is above that, the quality goes down a little and the pixels stay.',
        },
        {
          name: 'Family',
          text: 'Your husband or wife and each child need a photo of their own. Crop them one after another.',
        },
      ],
      next: {
        text: 'If you are selected, the visa itself needs new photos: {page}.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: 'Does this tool say whether my DV photo will pass?',
        answer:
          'No. It sets the pixels and the file size. Whether the face, the light and the background are right is for you to see, and for the State Department to decide.',
      },
      {
        question: "Can I send last year's photo again?",
        answer:
          'Better not. The entry asks for a recent photo, and an old one can cost you the whole entry. Take a new one.',
      },
      {
        question: 'What is the green card photo size after winning?',
        answer:
          'On paper it is 2 × 2 inches. Choose “Green card” under the documents of the United States for that.',
        next: {
          text: 'For any other document, see {page}.',
          tool: 'crop-image/photo-sizes',
        },
      },
      {
        question: 'Is the photo of my family uploaded?',
        answer: 'No. Every photo stays on your device, also while it is cropped.',
      },
    ],
    goodToKnow: [
      'The entry itself is free on the site of the State Department. This page has nothing to do with it.',
      'A scan of a printed photo often has too few pixels. A new photo from your phone is sharper.',
    ],
  },
  'photo-signature': {
    title: 'Photo and signature resize in KB, cm and pixels - free',
    description:
      'Photo and signature resizer for online forms: type the pixels or centimetres and the KB range from your notice, then crop and save. Free, no upload.',
    h1: 'Resize a photo and signature for an online form',
    intro:
      'Exam and job forms ask for exact pixels or centimetres and a file size such as 10 to 20 KB. Type the numbers from your notice, move the frame and save.',
    howTo: [
      'Add the photo or a scan of the signature.',
      'Type width, height and the two file sizes from your notice.',
      'Click Crop image. Then do the same with the other one.',
    ],
    keywords: [
      'pan card photo and signature size',
      'signature resize 10 to 20 kb',
      'photo and signature resizer',
      'for ssc',
      'for rrb',
      'for tnpsc',
      'for gds',
      'exam form',
    ],
    details: {
      heading: 'Where the numbers come from',
      note: "Those of the PAN card are from the issuer's instructions for applications signed with a certificate, December 2026.",
      items: [
        {
          name: 'SSC, RRB, TNPSC, GDS and other exams',
          text: 'The sizes change with every notice, so this page names none. A photo and signature resizer for SSC, RRB, TNPSC, GDS works with the numbers of your own notice.',
        },
        {
          name: 'PAN card photo and signature size',
          text: 'Signed with a digital certificate: photo 2.5 × 3.5 cm, at most 20 KB, and signature 4.5 × 2 cm, at most 10 KB, both JPEG at 200 dpi. Other ways of applying show their own limits at the upload step.',
        },
        {
          name: 'Signature resize 10 to 20 KB',
          text: 'Set the two limits, and the file lands between them if those pixels allow it. If not, you see the size that was reached.',
        },
      ],
      next: {
        text: 'For a passport, a visa or an ID card, see {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: 'Where do I find the right size for my form?',
        answer:
          'In the notice or the instructions of the exam, usually near the upload step. Do not trust sizes from other sites: they are often from an older notice.',
      },
      {
        question: 'Why is my file smaller than the lower limit?',
        answer:
          'Few pixels make a small file, also at the best quality. Choose the largest width and height that your notice allows.',
      },
      {
        question: 'How do I get a clean signature?',
        answer:
          'Sign with a dark pen on white paper, and take the photo from straight above in daylight. Then draw the frame close around it.',
      },
      {
        question: 'Are my photo and signature uploaded?',
        answer: 'No. Both stay on your device. Only you send them, with your form.',
      },
    ],
    goodToKnow: [
      'Tick “It is a signature” when you have no measurements: the frame then takes any shape.',
      'A kilobyte counts as 1,000 bytes here, so a file at the limit also fits where 1,024 are counted.',
      'The result is a JPG, which these forms ask for.',
    ],
  },
};
