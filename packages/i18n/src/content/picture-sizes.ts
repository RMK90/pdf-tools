import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from './measured/index.ts';
import type { Details, Question } from './types.ts';

type InBoth = Readonly<Record<Locale, OwnText>>;
type Items = readonly [busy: string, calm: string, use: string];

const [photoEn, photoAr] = [photoText('en'), photoText('ar')];
const noteEn = `Measured on two upright test photos of ${photoEn.megapixels} megapixels (${photoEn.pixels}). JPG quality runs from 1 to 100. Yours may differ.`;
const noteAr = `قياسات على صورتي اختبار طوليتين بدقة ${photoAr.megapixels} ميجابكسل (${photoAr.pixels}). تتراوح جودة JPG بين 1 و100. وقد تختلف نتيجتك.`;

const english = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  ...faq: readonly Question[]
): OwnText => ({
  description,
  details: {
    heading: `What ${size} leaves of a phone photo`,
    note: noteEn,
    items: [
      { name: 'Much detail', text: busy },
      { name: 'Calm, like a portrait', text: calm },
      { name: 'Good for', text: use },
    ],
    next,
  },
  faq,
});

const arabic = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  ...faq: readonly Question[]
): OwnText => ({
  description,
  details: {
    heading: `ماذا يبقى من صورة الهاتف في ${size}؟`,
    note: noteAr,
    items: [
      { name: 'كثيرة التفاصيل', text: busy },
      { name: 'هادئة، كصورة شخصية', text: calm },
      { name: 'فيمَ تفيد', text: use },
    ],
    next,
  },
  faq,
});

function at20kb(): InBoth {
  const [en, ar] = [picturesAt('en', '20kb'), picturesAt('ar', '20kb')];
  return {
    en: english(
      '20 KB',
      'Resize images to 20 KB or less, for a signature or a small photo in a form. The tool finds the best quality that fits. Free, and nothing is uploaded.',
      [
        `It shrank to ${en.pixels('busy')} pixels at quality ${en.quality('busy')}. Leaves and hair melt together.`,
        `With a plain background there was room for ${en.pixels('calm')} pixels at quality ${en.quality('calm')}.`,
        'A small picture beside a name, or a signature. A face can be recognised. Writing in the photo cannot be read, and on a large monitor the picture fills only a small corner, about a tenth of it or less.',
      ],
      { text: 'If the form lets you, ask for more than twice the room:', variant: '50kb' },
      {
        question: 'Why does my picture look blocky at 20 KB?',
        answer:
          'So few bytes have to cover the whole picture. Cut away what is not needed before you start: when only the face or the signature is left, every byte goes to the part that counts. A plain wall behind a person helps for the same reason.',
      },
      {
        question: 'Can I send a photographed document in 20 KB?',
        answer:
          'Not one that can be read. A page of text needs many more pixels than are left here. A single line, such as a signature or a number, works if you crop closely around it and photograph it in good light, dark ink on white paper.',
      },
    ),
    ar: arabic(
      '20 كيلوبايت',
      'صغّر حجم الصورة إلى 20 كيلو بايت أو أقل، لتوقيع أو صورة صغيرة في نموذج. تجد الأداة أفضل جودة تناسب الحجم. مجانًا، ولا تُرفع صورتك أبدًا.',
      [
        `تقلّصت إلى ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}، فاختلطت أوراق الشجر وخصل الشعر.`,
        `مع خلفية بسيطة اتسع المكان لعدد ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}.`,
        'لصورة صغيرة بجانب الاسم، أو لتوقيع. يمكن التعرف على الوجه، لكن الكتابة الظاهرة في الصورة لا تُقرأ، ولا تملأ الصورة إلا زاوية صغيرة من شاشة كبيرة، نحو عُشرها أو أقل.',
      ],
      { text: 'إذا سمح النموذج، فاطلب أكثر من ضعف هذه المساحة:', variant: '50kb' },
      {
        question: 'لماذا تظهر مربعات في صورتي عند 20 كيلوبايت؟',
        answer:
          'لأن عددًا قليلًا جدًا من البايتات يغطي الصورة كلها. قصّ ما لا تحتاجه قبل أن تبدأ، فعندما لا يبقى إلا الوجه أو التوقيع، تذهب كل المساحة إلى الجزء المهم. وللسبب نفسه يفيد أن يقف الشخص أمام جدار بسيط.',
      },
      {
        question: 'هل يمكنني إرسال صورة مستند في 20 كيلوبايت؟',
        answer:
          'ليس مستندًا يمكن قراءته، فصفحة النص تحتاج إلى بكسلات أكثر بكثير مما يبقى هنا. أما سطر واحد، كتوقيع أو رقم، فينجح إذا قصصت الصورة حوله مباشرة وصوّرته في ضوء جيد، بحبر داكن على ورق أبيض.',
      },
    ),
  };
}

function at50kb(): InBoth {
  const [en, ar] = [picturesAt('en', '50kb'), picturesAt('ar', '50kb')];
  return {
    en: english(
      '50 KB',
      'Resize a photo to 50 KB or less, for a portrait in a form or a profile. The tool will compress the image as little as it can. Free, nothing is uploaded.',
      [
        `It kept ${en.pixels('busy')} pixels at quality ${en.quality('busy')}: recognisable, without fine texture.`,
        `It kept ${en.pixels('calm')} pixels at quality ${en.quality('calm')}, and the face stayed the clearest part.`,
        'A portrait for a form or a profile that is shown about as large as a stamp or a card. Enlarged, it looks soft, and names on a badge are lost.',
      ],
      {
        text: 'For a picture that people will open and look at, go one step up:',
        variant: '100kb',
      },
      {
        question: 'My form asks for 50 KB and for a size in pixels. Do both work?',
        answer: `Yes, enter both. Asking for fewer pixels than ${en.pixels('busy')} even helps, because the same 50 KB then buys a better quality for each of them. If you ask for many more, the tool may have to go below your size, and says so.`,
      },
      {
        question: 'Should I choose JPG or PNG for 50 KB?',
        answer:
          'JPG, for any photo. A PNG keeps every pixel exactly, so the only way to make one smaller is to take pixels away, and very few would be left. PNG makes sense for a simple logo or a drawing with few colours.',
      },
    ),
    ar: arabic(
      '50 كيلوبايت',
      'صغّر حجم صورتك إلى 50 كيلو بايت أو أقل، لصورة شخصية في نموذج أو ملف تعريف. تختار الأداة أفضل جودة ممكنة. مجانًا، ولا تُرفع صورتك أبدًا.',
      [
        `احتفظت بعدد ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}: يمكن تمييز ما فيها، من دون الملمس الدقيق.`,
        `احتفظت بعدد ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، وبقي الوجه أوضح ما فيها.`,
        'لصورة شخصية في نموذج أو ملف تعريف تُعرض بحجم طابع أو بطاقة تقريبًا. وعند تكبيرها تبدو أقل حدة، ولا يُقرأ الاسم على شارة الصدر.',
      ],
      { text: 'لصورة سيفتحها الناس ويتأملونها، اصعد درجة واحدة:', variant: '100kb' },
      {
        question: 'يطلب النموذج 50 كيلوبايت ومقاسًا بالبكسل معًا. هل ينجح الأمران؟',
        answer: `نعم، اكتبهما معًا. بل إن طلب بكسلات أقل من ${ar.pixels('busy')} مفيد، لأن المساحة نفسها تمنح كل بكسل جودة أفضل. وإذا طلبت أكثر من ذلك بكثير، فقد تضطر الأداة إلى النزول عن المقاس المطلوب، وتخبرك بذلك.`,
      },
      {
        question: 'هل أختار JPG أم PNG عند 50 كيلوبايت؟',
        answer:
          'JPG لأي صورة فوتوغرافية. فصيغة PNG تحفظ كل بكسل بدقة، ولا سبيل إلى تصغيرها إلا بحذف البكسلات، فلا يبقى منها إلا القليل. وتناسب PNG شعارًا بسيطًا أو رسمًا قليل الألوان.',
      },
    ),
  };
}

function at100kb(): InBoth {
  const [en, ar] = [picturesAt('en', '100kb'), picturesAt('ar', '100kb')];
  return {
    en: english(
      '100 KB',
      'Compress an image to 100 KB or less, for an application or a message. Faces usually stay clear, and you see the result first. Free, nothing is uploaded.',
      [
        `It came down to ${en.pixels('busy')} pixels at quality ${en.quality('busy')}. Branches and bricks run into each other when you look closely.`,
        `It came down to ${en.pixels('calm')} pixels at quality ${en.quality('calm')}, so it looks better as well as larger.`,
        'Portraits in applications, pictures in a message, small pictures on a web page. Large letters on a sign can be read, a page of text cannot.',
      ],
      { text: 'To make a photographed page readable, take the next size:', variant: '200kb' },
      {
        question: 'Why do two photos from the same phone end at different sizes in pixels?',
        answer: `Detail costs bytes. A street or a tree changes from pixel to pixel, a wall or a sky does not. That is why our calm photo kept ${en.pixels('calm')} pixels and the detailed one only ${en.pixels('busy')}, both just under 100 KB.`,
      },
      {
        question: 'Is a sharp small picture better than a soft large one?',
        answer:
          'For a face, usually. The tool weighs both: it lowers quality first and takes pixels away only when that is not enough. To prefer sharpness, enter a smaller size in pixels yourself, next to the limit of 100 KB.',
      },
    ),
    ar: arabic(
      '100 كيلوبايت',
      'اضغط الصورة إلى 100 كيلو بايت أو أقل، لطلب تقديم أو رسالة. تبقى الوجوه واضحة عادةً، وترى النتيجة قبل الحفظ. مجانًا ومن دون حساب، ولا تُرفع أبدًا.',
      [
        `نزلت إلى ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}. وعند التدقيق تتداخل الأغصان وحجارة الجدران.`,
        `نزلت إلى ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، فهي أكبر وأجمل معًا.`,
        'للصور الشخصية في الطلبات، والصور في الرسائل، والصور الصغيرة في صفحات الويب. تُقرأ الحروف الكبيرة على لافتة، ولا تُقرأ صفحة من النص.',
      ],
      { text: 'لتكون صورة الصفحة مقروءة، اختر الحجم التالي:', variant: '200kb' },
      {
        question: 'لماذا تنتهي صورتان من الهاتف نفسه بعدد مختلف من البكسلات؟',
        answer: `لأن التفاصيل تشغل مساحة. فالشارع والشجرة يتغيران من بكسل إلى آخر، بخلاف الجدار والسماء. ولهذا احتفظت صورتنا الهادئة بعدد ${ar.pixels('calm')} بكسل، والصورة الكثيرة التفاصيل بعدد ${ar.pixels('busy')} فقط، وكلتاهما دون 100 كيلوبايت بقليل.`,
      },
      {
        question: 'أيهما أفضل: صورة صغيرة حادة أم كبيرة ناعمة؟',
        answer:
          'للوجوه، الصغيرة الحادة غالبًا. توازن الأداة بين الأمرين: تخفض الجودة أولًا، ولا تحذف البكسلات إلا إذا لم يكفِ ذلك. وإذا كنت تفضّل الحدّة، فاكتب بنفسك مقاسًا أصغر بالبكسل إلى جانب الحد 100 كيلوبايت.',
      },
    ),
  };
}

function at200kb(): InBoth {
  const [en, ar] = [picturesAt('en', '200kb'), picturesAt('ar', '200kb')];
  const [moreEn, moreAr] = [picturesAt('en', '500kb'), picturesAt('ar', '500kb')];
  return {
    en: english(
      '200 KB',
      'Reduce an image to 200 KB or less, for a website or a photo of one document page. The tool finds the best quality that fits. Free, nothing is uploaded.',
      [
        `${en.pixels('busy')} pixels were left, at quality ${en.quality('busy')}. On a phone it looks much like the original.`,
        `${en.pixels('calm')} pixels were left, at quality ${en.quality('calm')}, more than many laptop screens are high.`,
        'Pictures for a website or a listing, and a photo of one page, taken straight from above so that the page fills it. Normal print can then be read.',
      ],
      { text: 'If you may send more, the picture gains a lot:', variant: '500kb' },
      {
        question: 'How do I photograph a document so that 200 KB is enough?',
        answer:
          'Hold the phone right above the page, fill the picture with it, and use daylight. A table around the page and shadows across it use up bytes that the letters need. For more than one page, make a PDF instead.',
      },
      {
        question: 'My limit is 500 KB. Is it safer to go down to 200 KB?',
        answer: `No, it only costs detail. The same photo kept ${moreEn.pixels('busy')} pixels at 500 KB and ${en.pixels('busy')} here. Files at the limit are accepted like smaller ones, and the tool stays below it.`,
      },
    ),
    ar: arabic(
      '200 كيلوبايت',
      'قلّل حجم الصورة إلى 200 كيلو بايت أو أقل، لموقع أو لصورة صفحة من مستند. تجد الأداة أفضل جودة تناسب الحجم. مجانًا، ولا تُرفع صورتك أبدًا.',
      [
        `بقي منها ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}، وتبدو على الهاتف قريبة جدًا من الأصل.`,
        `بقي منها ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، وهو ارتفاع يزيد على ارتفاع شاشات محمولة كثيرة.`,
        'لصور موقع أو إعلان، ولصورة صفحة واحدة ملتقطة من فوقها مباشرة بحيث تملأ الصورة، فتُقرأ عندها الحروف العادية.',
      ],
      { text: 'إذا كان مسموحًا لك بأكثر، فستكسب الصورة الكثير:', variant: '500kb' },
      {
        question: 'كيف أصوّر مستندًا بحيث تكفيه 200 كيلوبايت؟',
        answer:
          'أمسك الهاتف فوق الصفحة مباشرة، واجعلها تملأ الصورة، وصوّر في ضوء النهار. فالطاولة حول الصفحة والظلال فوقها تستهلك مساحة تحتاجها الحروف. ولأكثر من صفحة، أنشئ ملف PDF بدلًا من ذلك.',
      },
      {
        question: 'الحد المسموح لي 500 كيلوبايت. هل النزول إلى 200 أكثر أمانًا؟',
        answer: `لا، بل تخسر تفاصيل من دون فائدة. احتفظت الصورة نفسها بعدد ${moreAr.pixels('busy')} بكسل عند 500 كيلوبايت، وبعدد ${ar.pixels('busy')} هنا. والملف القريب من الحد مقبول كالأصغر منه، والأداة لا تتجاوزه.`,
      },
    ),
  };
}

function at500kb(): InBoth {
  const [en, ar] = [picturesAt('en', '500kb'), picturesAt('ar', '500kb')];
  return {
    en: english(
      '500 KB',
      'Compress a photo to 500 KB or less, a size that suits a full screen. The tool finds the best quality that fits. Free, and your picture is never uploaded.',
      [
        `The result has ${en.pixels('busy')} pixels at quality ${en.quality('busy')}. Look closely at grass or fabric to see a difference.`,
        `The result has ${en.pixels('calm')} pixels at quality ${en.quality('calm')}, three quarters of the width it had.`,
        'Full-screen viewing on a computer, photos of documents with small print, and small prints on paper.',
      ],
      {
        text: 'To keep a calm photo at its full size in pixels, double the limit:',
        variant: '1mb',
      },
      {
        question: 'Why does the tool take pixels away and not more quality?',
        answer: `Below a quality of about ${en.quality('busy')}, squares and coloured edges appear that everyone notices. Somewhat fewer pixels are noticed by nobody until the picture is enlarged. So quality stops there, and the size in pixels gives way.`,
      },
      {
        question: 'Can I still enlarge a part of the picture later?',
        answer:
          'To a degree. Cutting out half of the width still leaves enough for a web page. If you plan to crop, do it first on the original, and bring the cut-out to 500 KB afterwards. That way the whole limit is spent on the part you want to show.',
      },
    ),
    ar: arabic(
      '500 كيلوبايت',
      'خفّض حجم الصورة إلى 500 كيلو بايت أو أقل، وهو حجم يناسب العرض على شاشة كاملة. تجد الأداة أفضل جودة تناسب الحجم. مجانًا، ولا تُرفع صورتك أبدًا.',
      [
        `أصبحت ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}. ولن ترى فرقًا إلا إذا دققت في العشب أو القماش.`,
        `أصبحت ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، أي ثلاثة أرباع عرضها الأصلي.`,
        'للعرض على شاشة الحاسوب كاملة، ولصور المستندات ذات الخط الصغير، وللطباعة بمقاسات صغيرة.',
      ],
      { text: 'لتحتفظ الصورة الهادئة بكل بكسلاتها، ضاعف الحد:', variant: '1mb' },
      {
        question: 'لماذا تحذف الأداة بكسلات ولا تخفض الجودة أكثر؟',
        answer: `عندما تنزل الجودة عن نحو ${ar.quality('busy')} تظهر مربعات وحواف ملونة يلاحظها الجميع. أما نقص البكسلات قليلًا فلا يلاحظه أحد حتى تُكبَّر الصورة. لذلك تتوقف الجودة عند هذا الحد ويقلّ عدد البكسلات.`,
      },
      {
        question: 'هل يمكنني تكبير جزء من الصورة لاحقًا؟',
        answer:
          'إلى حدّ ما. فإذا اقتطعت نصف العرض بقي ما يكفي لصفحة ويب. وإن كنت تنوي القص، فابدأ به على الصورة الأصلية، ثم صغّر الجزء المقتطع إلى 500 كيلوبايت. وهكذا تذهب المساحة كلها إلى الجزء الذي تريد إظهاره.',
      },
    ),
  };
}

function at1mb(): InBoth {
  const [en, ar] = [picturesAt('en', '1mb'), picturesAt('ar', '1mb')];
  // The words below say that this photograph keeps all of its pixels.
  if (!en.keepsPixels('calm') || en.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return {
    en: english(
      '1 MB',
      'Reduce a photo to 1 MB or less. It usually keeps most of its pixels, enough for common print sizes. Free, no sign-up, and your photo is never uploaded.',
      [
        `It gave up about a tenth of its width and height, to ${en.pixels('busy')} pixels at quality ${en.quality('busy')}.`,
        `It kept all of its ${en.pixels('calm')} pixels. Only the quality went down, to ${en.quality('calm')}.`,
        'Photo prints of the usual sizes, presentations, and archives where the original is kept elsewhere.',
      ],
      { text: 'To keep every pixel of a detailed photo too:', variant: '2mb' },
      {
        question: 'Is a photo of 1 MB good enough to print?',
        answer: `Yes, for an album or a frame on a desk: even our detailed photo had ${en.pixels('busy')} pixels left. For a poster, send the original, since paper that large shows what was taken away.`,
      },
      {
        question: 'Does it matter which phone took the picture?',
        answer:
          'Only a little. A camera with more megapixels stores more than 1 MB can hold, so its photos lose more pixels on the way and end near the same place. What the picture shows makes a larger difference: quiet snow keeps more than a crowded market.',
      },
    ),
    ar: arabic(
      '1 ميجابايت',
      'اضغط صورتك إلى 1 ميجا أو أقل. تحتفظ الصورة عادةً بمعظم بكسلاتها، بما يكفي للطباعة بالمقاسات المعتادة. مجانًا ومن دون حساب، ولا تُرفع صورتك أبدًا.',
      [
        `تخلّت عن نحو عُشر عرضها وارتفاعها، فأصبحت ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}.`,
        `احتفظت بكل بكسلاتها، وهي ${ar.pixels('calm')}، ونزلت الجودة وحدها إلى ${ar.quality('calm')}.`,
        'لطباعة الصور بالمقاسات المعتادة، وللعروض التقديمية، وللأرشيف عندما يكون الأصل محفوظًا في مكان آخر.',
      ],
      { text: 'لتحتفظ الصورة الكثيرة التفاصيل بكل بكسلاتها أيضًا:', variant: '2mb' },
      {
        question: 'هل تصلح صورة حجمها 1 ميجابايت للطباعة؟',
        answer: `نعم، لألبوم أو لإطار على المكتب: بقي في صورتنا الكثيرة التفاصيل نفسها ${ar.pixels('busy')} بكسل. أما للملصق الكبير فأرسل الأصل، لأن الورق بهذا المقاس يُظهر ما حُذف.`,
      },
      {
        question: 'هل يهم أي هاتف التقط الصورة؟',
        answer:
          'قليلًا فقط. فالكاميرا ذات الميجابكسل الأكثر تحفظ أكثر مما يتسع له 1 ميجابايت، فتفقد صورها بكسلات أكثر وتنتهي قرب النتيجة نفسها. وما تُظهره الصورة أهم من ذلك: فمنظر ثلجي هادئ يحتفظ بأكثر مما يحتفظ به سوق مزدحم.',
      },
    ),
  };
}

function at2mb(): InBoth {
  const [en, ar] = [picturesAt('en', '2mb'), picturesAt('ar', '2mb')];
  if (!en.keepsPixels('calm') || !en.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return {
    en: english(
      '2 MB',
      'Shrink an image to 2 MB or less. At normal size you usually see no difference, and photos from a phone keep their pixels. Free, and nothing is uploaded.',
      [
        `Every pixel stayed. The file went from ${en.before('busy')} to ${en.size('busy')} through quality alone, which is now ${en.quality('busy')}.`,
        `Every pixel stayed here as well, at quality ${en.quality('calm')}. The original had ${en.before('calm')}.`,
        'Nearly everything the original is good for: large prints, cutting out a detail later, or handing it to a designer.',
      ],
      {
        text: 'This is our largest ready-made limit for pictures. For another one, type it into the tool on its main page:',
      },
      {
        question: 'Can anyone tell a 2 MB photo from the original?',
        answer: `Side by side and enlarged, perhaps, in fine patterns. At normal size, no: at quality ${en.quality('busy')} the changes are too small to see.`,
      },
      {
        question: 'My picture is below 2 MB already. Should I use this page?',
        answer:
          'There is no need. The tool would save it anew as a JPG of high quality, which can even be larger than what you have, though never above 2 MB. It does remove the place and date, if that is what you want. Otherwise send the file as it is.',
      },
    ),
    ar: arabic(
      '2 ميجابايت',
      'صغّر الصورة إلى 2 ميجا أو أقل. لا تلاحظ عادةً فرقًا بالحجم العادي، وتحتفظ صورة الهاتف ببكسلاتها. مجانًا ومن دون حساب، ولا تُرفع صورتك أبدًا.',
      [
        `بقي كل بكسل في مكانه. وخفض الجودة إلى ${ar.quality('busy')} كان كافيًا وحده لينزل الملف من ${ar.before('busy')} إلى ${ar.size('busy')}.`,
        `لم ينقص منها بكسل واحد أيضًا. كان حجم الأصل ${ar.before('calm')}، واستقرت الجودة عند ${ar.quality('calm')}.`,
        'لكل ما يصلح له الأصل تقريبًا: الطباعة بمقاسات كبيرة، أو اقتطاع جزء منها لاحقًا، أو تسليمها إلى مصمم.',
      ],
      {
        text: 'هذا أكبر حد جاهز لدينا للصور. ولحد آخر، اكتبه في الأداة على صفحتها الرئيسية:',
      },
      {
        question: 'هل يستطيع أحد التمييز بين صورة 2 ميجابايت والأصل؟',
        answer: `ربما في الأنماط الدقيقة إذا كُبّرتا ووُضعتا جنبًا إلى جنب. أما بالحجم العادي فلا، فالتغييرات عند الجودة ${ar.quality('busy')} أصغر من أن تُرى.`,
      },
      {
        question: 'صورتي أصغر من 2 ميجابايت أصلًا. هل أستخدم هذه الصفحة؟',
        answer:
          'لا حاجة إلى ذلك. ستحفظها الأداة من جديد بصيغة JPG وبجودة عالية، وقد تصبح أكبر مما لديك، لكنها لن تتجاوز 2 ميجابايت. غير أنها تحذف المكان والتاريخ، إن كان هذا ما تريده. وإلا فأرسل ملفك كما هو، فلن تكسب شيئًا من حفظه مرة ثانية.',
      },
    ),
  };
}

/** The page for an exact size in pixels. */
function at480x640(): InBoth {
  const [en, ar] = [picturesAt('en', '480x640'), picturesAt('ar', '480x640')];
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    en: {
      description:
        'Resize a picture to 480 x 640 pixels, showing all of it or filling the whole size. Free, without an account, and your picture is never uploaded.',
      details: {
        heading: 'What happens to your photo at 480 x 640',
        note: noteEn,
        items: [
          {
            name: 'An upright phone photo',
            text: 'Most phones take photos in this shape, so nothing is cut off and nothing is added. Both choices give the same picture.',
          },
          {
            name: 'A photo taken sideways',
            text: `“Show all of it” leaves a picture ${height} pixels high, with white above and below. “Fill the size” keeps the middle ${width}% of the width and cuts off the rest.`,
          },
          {
            name: 'Size of the file',
            text: `Our photos came to ${en.size('busy')} and ${en.size('calm')} at quality ${en.quality('busy')}. No limit is set on this page.`,
          },
        ],
        next: {
          text: 'For any other width and height, enter them in the tool on its main page:',
        },
      },
      faq: [
        {
          question: 'Is 480 x 640 upright or sideways?',
          answer:
            'Upright. The width comes first, so the picture is 480 pixels wide and 640 high. If your form wants it sideways, swap the two numbers in the tool.',
        },
        {
          question: 'My form also limits the size of the file. How do I set both?',
          answer:
            'Under “Size of the file”, choose a number of kilobytes. The picture keeps 480 by 640 pixels as long as quality alone can reach the limit. With a very low limit some pixels have to go too, and the result says so.',
        },
        {
          question: 'My picture is smaller than that. Will it get sharper?',
          answer:
            'No. It is stretched to the size, which adds pixels but no detail. Look for a larger version of the picture first.',
        },
      ],
    },
    ar: {
      description:
        'غيّر حجم صورتك إلى 480 × 640 بكسل، مع إظهار الصورة كاملة أو ملء المقاس كله. مجانًا ومن دون حساب، ولا تُرفع صورتك إلى أي خادم أبدًا.',
      details: {
        heading: 'ماذا يحدث لصورتك عند 480 × 640؟',
        note: noteAr,
        items: [
          {
            name: 'صورة هاتف طولية',
            text: 'تلتقط معظم الهواتف الصور بهذا الشكل، فلا يُقصّ منها شيء ولا يُضاف إليها شيء، والخياران يعطيان الصورة نفسها.',
          },
          {
            name: 'صورة ملتقطة بالعرض',
            text: `مع «إظهار الصورة كاملة» يصبح ارتفاع الصورة ${height} بكسل، ويظهر الأبيض فوقها وتحتها. ومع «ملء المقاس» يبقى ${width}% من العرض في الوسط ويُقصّ الباقي.`,
          },
          {
            name: 'حجم الملف',
            text: `بلغت صورتانا ${ar.size('busy')} و${ar.size('calm')} بجودة ${ar.quality('busy')}. ولا يوجد حد للحجم في هذه الصفحة.`,
          },
        ],
        next: {
          text: 'لأي عرض وارتفاع آخرين، اكتبهما في الأداة على صفحتها الرئيسية:',
        },
      },
      faq: [
        {
          question: 'هل 480 × 640 مقاس طولي أم عرضي؟',
          answer:
            'طولي. يُكتب العرض أولًا، فعرض الصورة 480 بكسل وارتفاعها 640. وإذا أراد النموذج صورة عرضية، فبدّل الرقمين في الأداة.',
        },
        {
          question: 'يحدد النموذج حجم الملف أيضًا. كيف أضبط الاثنين؟',
          answer:
            'اختر عددًا من الكيلوبايت في خيار «حجم الملف». تحتفظ الصورة بمقاس 480 في 640 بكسل ما دام خفض الجودة وحده يكفي. ومع حد منخفض جدًا لا بد من حذف بكسلات أيضًا، وتوضّح النتيجة ذلك.',
        },
        {
          question: 'صورتي أصغر من هذا المقاس. هل ستصبح أوضح؟',
          answer:
            'لا. تُمدَّد إلى هذا المقاس، فتزيد البكسلات ولا تزيد التفاصيل. ابحث أولًا عن نسخة أكبر من الصورة.',
        },
      ],
    },
  };
}

/** By the id of the variant. */
export const pictureSizes: Readonly<Record<string, InBoth>> = {
  '20kb': at20kb(),
  '50kb': at50kb(),
  '100kb': at100kb(),
  '200kb': at200kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '480x640': at480x640(),
};
