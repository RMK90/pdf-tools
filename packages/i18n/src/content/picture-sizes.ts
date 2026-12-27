import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from './measured/index.ts';
import type { Details } from './types.ts';

type InBoth = Readonly<Record<Locale, OwnText>>;
type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const [photoEn, photoAr] = [photoText('en'), photoText('ar')];
const noteEn = `Measured on two test photos of ${photoEn.megapixels} megapixels (${photoEn.pixels}). JPG quality runs from 1 to 100.`;
const noteAr = `قياسات على صورتي اختبار بدقة ${photoAr.megapixels} ميجابكسل (${photoAr.pixels}). جودة JPG بين 1 و100.`;

const uploadedEn = {
  question: 'Is my image uploaded?',
  answer: "No. It's resized on your device.",
};
const uploadedAr = { question: 'هل تُرفع صورتي؟', answer: 'لا. يتغير حجمها على جهازك.' };

const english = (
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
    note: noteEn,
    items: [
      { name: 'A detailed photo', text: busy },
      { name: 'A calm one, like a portrait', text: calm },
      { name: 'Good for', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploadedEn],
  goodToKnow,
});

const arabic = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `ماذا يبقى من صورة الهاتف في ${size}؟`,
    note: noteAr,
    items: [
      { name: 'صورة كثيرة التفاصيل', text: busy },
      { name: 'صورة هادئة، كالصورة الشخصية', text: calm },
      { name: 'فيمَ تفيد', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploadedAr],
  goodToKnow,
});

function at20kb(): InBoth {
  const [en, ar] = [picturesAt('en', '20kb'), picturesAt('ar', '20kb')];
  return {
    en: english(
      '20 KB',
      'Resize images to 20 KB or less, for a signature or a small photo in a form. Get the best quality that fits. Free, no sign-up, nothing uploaded.',
      [
        `It shrank to ${en.pixels('busy')} pixels at quality ${en.quality('busy')}. Leaves and hair run together.`,
        `A plain background left room for ${en.pixels('calm')} pixels at quality ${en.quality('calm')}.`,
        "A small photo beside a name, or a signature. Faces are recognisable, but writing in the photo isn't readable.",
      ],
      { text: 'If the form allows it, use more than twice the space:', variant: '50kb' },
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
    ),
    ar: arabic(
      '20 كيلوبايت',
      'صغّر حجم الصورة إلى 20 كيلو بايت أو أقل، لتوقيع أو صورة صغيرة في نموذج، بأفضل جودة تناسب الحجم. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      [
        `أصبحت ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}، فاختلطت أوراق الشجر وخصل الشعر.`,
        `تركت الخلفية البسيطة مكانًا لعدد ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}.`,
        'لصورة صغيرة بجانب الاسم أو لتوقيع. يمكن تمييز الوجه، لكن الكتابة التي في الصورة لا تُقرأ.',
      ],
      { text: 'إذا سمح النموذج، فاستخدم أكثر من ضعف المساحة:', variant: '50kb' },
      [
        [
          'لماذا تظهر مربعات في صورتي عند 20 كيلوبايت؟',
          'لأن بيانات قليلة جدًا تغطي الصورة كلها. قص الصورة حول الوجه أو التوقيع أولًا، فتذهب كلها إلى الجزء المهم.',
        ],
        [
          'هل يمكن إرسال صورة مستند في 20 كيلوبايت؟',
          'ليس مستندًا مقروءًا. لكن سطرًا واحدًا، كتوقيع أو رقم، ينجح إذا قصصت الصورة حوله مباشرة.',
        ],
      ],
      'يفيد أن يقف الشخص أمام جدار بسيط، فهو يشغل مساحة قليلة ويترك أكثرها للوجه.',
      'صوّر التوقيع في إضاءة جيدة، بحبر داكن على ورق أبيض.',
      'لا تملأ صورة بهذا الحجم إلا زاوية صغيرة من شاشة كبيرة.',
    ),
  };
}

function at50kb(): InBoth {
  const [en, ar] = [picturesAt('en', '50kb'), picturesAt('ar', '50kb')];
  return {
    en: english(
      '50 KB',
      'Resize a photo to 50 KB or less, for a portrait in a form or a profile. You compress the image only as far as needed. Free, nothing uploaded.',
      [
        `It kept ${en.pixels('busy')} pixels at quality ${en.quality('busy')}: recognisable, but without fine texture.`,
        `It kept ${en.pixels('calm')} pixels at quality ${en.quality('calm')}, and the face stayed the clearest part.`,
        'A portrait in a form or a profile, shown about as large as a stamp or a card. It looks soft when enlarged.',
      ],
      { text: 'For a photo that people will open and look at, go one step up:', variant: '100kb' },
      [
        [
          'My form asks for 50 KB and for exact pixels. Can I set both?',
          `Yes. Fewer pixels than ${en.pixels('busy')} even look better, because each one gets more of the 50 KB. If you ask for many more, you may get fewer than you entered.`,
        ],
        [
          'JPG or PNG for 50 KB?',
          'JPG for any photo. A PNG can only shrink by losing pixels, and very few would be left. Use PNG for a simple logo.',
        ],
      ],
      'Small lettering, such as a name on a badge, is lost at this size.',
      'Crop the photo to head and shoulders first, and the face keeps more detail.',
    ),
    ar: arabic(
      '50 كيلوبايت',
      'صغّر حجم صورتك إلى 50 كيلو بايت أو أقل، لصورة شخصية في نموذج أو ملف تعريف، بأفضل جودة ممكنة. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      [
        `احتفظت بمقاس ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}: واضحة المعالم من دون التفاصيل الدقيقة.`,
        `احتفظت بمقاس ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، وبقي الوجه أوضح ما فيها.`,
        'لصورة شخصية في نموذج أو ملف تعريف، بحجم طابع أو بطاقة تقريبًا. وتقل حدّتها عند التكبير.',
      ],
      { text: 'لصورة سيفتحها الناس ويتأملونها، اختر الحجم التالي:', variant: '100kb' },
      [
        [
          'يطلب النموذج 50 كيلوبايت ومقاسًا بالبكسل. هل يمكن الاثنان؟',
          `نعم. وتبدو الصورة أفضل ببكسلات أقل من ${ar.pixels('busy')}، لأن نصيب كل بكسل يزيد. أما إذا طلبت أكثر بكثير، فقد تحصل على بكسلات أقل مما كتبت.`,
        ],
        [
          'JPG أم PNG عند 50 كيلوبايت؟',
          'JPG لأي صورة فوتوغرافية. فصورة PNG لا تصغر إلا بحذف البكسلات، ولن يبقى منها إلا القليل. استخدم PNG لشعار بسيط.',
        ],
      ],
      'تضيع في هذا الحجم الكتابة الصغيرة، كالاسم على بطاقة التعريف.',
      'قص الصورة حول الرأس والكتفين أولًا، فيحتفظ الوجه بتفاصيل أكثر.',
    ),
  };
}

function at100kb(): InBoth {
  const [en, ar] = [picturesAt('en', '100kb'), picturesAt('ar', '100kb')];
  return {
    en: english(
      '100 KB',
      'Compress an image to 100 KB or less, for an application or a message. Faces usually stay clear, and you compare before you save. Free, nothing uploaded.',
      [
        `It came down to ${en.pixels('busy')} pixels at quality ${en.quality('busy')}. Up close, branches and bricks blur together.`,
        `It came down to ${en.pixels('calm')} pixels at quality ${en.quality('calm')}, both larger and cleaner.`,
        "Portraits in applications, images in a message, small images on a web page. Large letters on a sign are readable, a page of text isn't.",
      ],
      { text: 'To make a photographed page readable, take the next size:', variant: '200kb' },
      [
        [
          'Why do two photos end up with different pixel sizes?',
          `Detail takes space. A tree changes from pixel to pixel, a wall doesn't. So our calm photo kept ${en.pixels('calm')} pixels and the detailed one ${en.pixels('busy')}.`,
        ],
        [
          'Is a sharp small image better than a soft large one?',
          'For faces, usually. Enter a smaller size in pixels next to the 100 KB limit, and the image comes out sharper.',
        ],
      ],
      "Quality is lowered first. Pixels are removed only when that isn't enough.",
      'Blurred backgrounds, as in portrait mode, leave more room for the face.',
    ),
    ar: arabic(
      '100 كيلوبايت',
      'اضغط الصورة إلى 100 كيلو بايت أو أقل، لطلب تقديم أو رسالة. تبقى الوجوه واضحة عادةً، وتقارن قبل الحفظ. مجانًا وبدون تسجيل، ولا تُرفع صورتك.',
      [
        `نزلت إلى ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}. وعن قرب تتداخل الأغصان وحجارة الجدران.`,
        `نزلت إلى ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، فهي أكبر وأنقى معًا.`,
        'للصور الشخصية في الطلبات، وصور الرسائل، والصور الصغيرة في المواقع. تُقرأ الحروف الكبيرة على لافتة، ولا تُقرأ صفحة نص.',
      ],
      { text: 'لتكون صورة الصفحة مقروءة، اختر الحجم التالي:', variant: '200kb' },
      [
        [
          'لماذا يختلف عدد البكسلات بين صورتين؟',
          `لأن التفاصيل تشغل مساحة. تتغير الشجرة من بكسل إلى آخر، ولا يتغير الجدار. لذلك احتفظت صورتنا الهادئة بمقاس ${ar.pixels('calm')} بكسل، والأخرى بمقاس ${ar.pixels('busy')}.`,
        ],
        [
          'أيهما أفضل: صورة صغيرة حادة أم كبيرة أقل حدّة؟',
          'للوجوه، الصغيرة الحادة غالبًا. اكتب مقاسًا أصغر بالبكسل إلى جانب حد 100 كيلوبايت، فتخرج الصورة أوضح.',
        ],
      ],
      'تنخفض الجودة أولًا، ولا تُحذف البكسلات إلا إذا لم يكفِ ذلك.',
      'الخلفية الضبابية، كما في وضع الصورة الشخصية، تترك مساحة أكبر للوجه.',
    ),
  };
}

function at200kb(): InBoth {
  const [en, ar] = [picturesAt('en', '200kb'), picturesAt('ar', '200kb')];
  const [moreEn, moreAr] = [picturesAt('en', '500kb'), picturesAt('ar', '500kb')];
  return {
    en: english(
      '200 KB',
      'Reduce an image to 200 KB or less, for a website or a photo of one document page. Get the best quality that fits. Free, and nothing is uploaded.',
      [
        `${en.pixels('busy')} pixels were left at quality ${en.quality('busy')}. On a phone it looks much like the original.`,
        `${en.pixels('calm')} pixels were left at quality ${en.quality('calm')}, more than many laptop screens show.`,
        'Images for a website or a listing, and a photo of one page that fills the frame. Normal print is then readable.',
      ],
      { text: 'If you can send more, the image gains a lot:', variant: '500kb' },
      [
        [
          'How do I photograph a document so 200 KB is enough?',
          'Hold the phone straight above the page, fill the frame with it, and use daylight. A table and shadows around it waste space that the letters need.',
        ],
        [
          'My limit is 500 KB. Is 200 KB safer?',
          `No, you only lose detail: the same photo kept ${moreEn.pixels('busy')} pixels at 500 KB and ${en.pixels('busy')} here. The result never goes over the limit.`,
        ],
      ],
      'For more than one page, make a PDF instead of sending several photos.',
      'Websites load faster with images of this size than with full phone photos.',
    ),
    ar: arabic(
      '200 كيلوبايت',
      'قلّل حجم الصورة إلى 200 كيلو بايت أو أقل، لموقع أو لصورة صفحة من مستند، بأفضل جودة تناسب الحجم. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      [
        `بقي منها ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}، وتبدو على الهاتف قريبة جدًا من الأصل.`,
        `بقي منها ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، أكثر مما تعرضه شاشات محمولة كثيرة.`,
        'لصور موقع أو إعلان، ولصورة صفحة واحدة تملأ الإطار، فتُقرأ حروفها العادية.',
      ],
      { text: 'إذا كان مسموحًا لك بأكثر، فستكسب الصورة الكثير:', variant: '500kb' },
      [
        [
          'كيف أصوّر مستندًا بحيث تكفيه 200 كيلوبايت؟',
          'أمسك الهاتف فوق الصفحة مباشرة واجعلها تملأ الإطار، وصوّر في ضوء النهار. فالطاولة والظلال تأخذ مساحة تحتاجها الحروف.',
        ],
        [
          'الحد المسموح لي 500 كيلوبايت. هل 200 أضمن؟',
          `لا، تخسر تفاصيل فقط: احتفظت الصورة نفسها بمقاس ${moreAr.pixels('busy')} بكسل عند 500 كيلوبايت، وبمقاس ${ar.pixels('busy')} هنا. ولا تتجاوز النتيجة الحد أبدًا.`,
        ],
      ],
      'لأكثر من صفحة، أنشئ ملف PDF بدلًا من إرسال عدة صور.',
      'تفتح المواقع أسرع بصور من هذا الحجم مما تفتح بصور الهاتف الكاملة.',
    ),
  };
}

function at500kb(): InBoth {
  const [en, ar] = [picturesAt('en', '500kb'), picturesAt('ar', '500kb')];
  return {
    en: english(
      '500 KB',
      'Compress a photo to 500 KB or less, a size that suits a full screen. Get the best quality that fits. Free, no sign-up, and nothing is uploaded.',
      [
        `The result has ${en.pixels('busy')} pixels at quality ${en.quality('busy')}. You have to look closely at grass or fabric to see a difference.`,
        `The result has ${en.pixels('calm')} pixels at quality ${en.quality('calm')}, three quarters of the original width.`,
        'Full-screen viewing on a computer, photos of documents with small print, and small prints on paper.',
      ],
      { text: 'To keep a calm photo at its full pixel size, double the limit:', variant: '1mb' },
      [
        [
          'Why do I get fewer pixels, and not just lower quality?',
          `Below a quality of about ${en.quality('busy')}, everyone notices blocks and coloured edges. Slightly fewer pixels go unnoticed until you enlarge the image.`,
        ],
        [
          'Should I crop before or after?',
          'Before. Crop the original first, then bring the result to 500 KB. The whole limit then goes to the part you want to show.',
        ],
      ],
      'You can still cut out half of the width later and have enough for a web page.',
      'Many messengers shrink photos when you send them. Send yours as a file to keep it as it is.',
    ),
    ar: arabic(
      '500 كيلوبايت',
      'خفّض حجم الصورة إلى 500 كيلو بايت أو أقل، وهو حجم يناسب العرض على شاشة كاملة، بأفضل جودة ممكنة. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      [
        `أصبحت ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}. ولا ترى فرقًا إلا إذا دققت في العشب أو القماش.`,
        `أصبحت ${ar.pixels('calm')} بكسل بجودة ${ar.quality('calm')}، أي ثلاثة أرباع عرضها الأصلي.`,
        'للعرض على شاشة الكمبيوتر كاملة، ولصور المستندات ذات الخط الصغير، وللطباعة بمقاسات صغيرة.',
      ],
      { text: 'لتحتفظ الصورة الهادئة بكل بكسلاتها، ضاعف الحد:', variant: '1mb' },
      [
        [
          'لماذا يقل عدد البكسلات ولا تنخفض الجودة وحدها؟',
          `عندما تنزل الجودة عن نحو ${ar.quality('busy')} يلاحظ الجميع المربعات والحواف الملونة. أما نقص البكسلات قليلًا فلا يظهر حتى تكبّر الصورة.`,
        ],
        [
          'هل أقص الصورة قبل التصغير أم بعده؟',
          'قبله. قص الصورة الأصلية أولًا، ثم صغّر النتيجة إلى 500 كيلوبايت، فتذهب المساحة كلها إلى الجزء الذي تريد إظهاره.',
        ],
      ],
      'يمكنك لاحقًا اقتطاع نصف العرض ويبقى ما يكفي لصفحة ويب.',
      'تصغّر تطبيقات مراسلة كثيرة الصور عند إرسالها. أرسل صورتك كملف لتبقى كما هي.',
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
      'Reduce a photo to 1 MB or less. It usually keeps most of its pixels, enough for common print sizes. Free, no sign-up, and nothing is uploaded.',
      [
        `It lost about a tenth of its width and height, to ${en.pixels('busy')} pixels at quality ${en.quality('busy')}.`,
        `It kept all of its ${en.pixels('calm')} pixels. Only the quality went down, to ${en.quality('calm')}.`,
        'Photo prints in common sizes, presentations, and archives where you keep the original elsewhere.',
      ],
      { text: 'To keep every pixel of a detailed photo too:', variant: '2mb' },
      [
        [
          'Is a 1 MB photo good enough to print?',
          `Yes, for an album or a frame on a desk: even our detailed photo kept ${en.pixels('busy')} pixels. For a poster, send the original.`,
        ],
        [
          'Does it matter which phone took the photo?',
          "Only a little. More megapixels means more to remove, so the results end up close. What's in the photo matters more.",
        ],
      ],
      'A quiet scene, such as snow, keeps more pixels than a crowded market.',
      'Sending several photos by email? Ten of these make about 10 MB.',
    ),
    ar: arabic(
      '1 ميجابايت',
      'اضغط صورتك إلى 1 ميجا أو أقل. تحتفظ الصورة عادةً بمعظم بكسلاتها، بما يكفي للطباعة بالمقاسات المعتادة. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      [
        `فقدت نحو عُشر عرضها وارتفاعها، فأصبحت ${ar.pixels('busy')} بكسل بجودة ${ar.quality('busy')}.`,
        `احتفظت بكل بكسلاتها، وهي ${ar.pixels('calm')}، ونزلت الجودة وحدها إلى ${ar.quality('calm')}.`,
        'لطباعة الصور بالمقاسات المعتادة، وللعروض التقديمية، وللأرشيف إذا كان الأصل محفوظًا في مكان آخر.',
      ],
      { text: 'لتحتفظ الصورة الكثيرة التفاصيل بكل بكسلاتها أيضًا:', variant: '2mb' },
      [
        [
          'هل تصلح صورة حجمها 1 ميجابايت للطباعة؟',
          `نعم، لألبوم أو إطار على المكتب: احتفظت صورتنا الكثيرة التفاصيل بمقاس ${ar.pixels('busy')} بكسل. أما للملصق الكبير فأرسل الأصل.`,
        ],
        [
          'هل يهم نوع الهاتف الذي التقط الصورة؟',
          'قليلًا فقط. كلما زادت الميجابكسلات زاد ما يُحذف، فتتقارب النتائج. والأهم هو ما في الصورة نفسها.',
        ],
      ],
      'يحتفظ المشهد الهادئ، كالثلج، ببكسلات أكثر من سوق مزدحم.',
      'ترسل عدة صور بالبريد؟ عشر صور من هذا الحجم نحو 10 ميجابايت.',
    ),
  };
}

function at2mb(): InBoth {
  const [en, ar] = [picturesAt('en', '2mb'), picturesAt('ar', '2mb')];
  if (!en.keepsPixels('calm') || !en.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return {
    en: english(
      '2 MB',
      'Shrink an image to 2 MB or less. At normal size you usually see no difference, and phone photos keep their pixels. Free, and nothing is uploaded.',
      [
        `It kept every pixel. The file went from ${en.before('busy')} to ${en.size('busy')} through quality alone, now ${en.quality('busy')}.`,
        `It kept every pixel too, at quality ${en.quality('calm')}. The original was ${en.before('calm')}.`,
        'Nearly everything the original is good for: large prints, cropping later, or handing it to a designer.',
      ],
      { text: 'For any other limit, enter it on the main page:' },
      [
        [
          'Can anyone tell a 2 MB photo from the original?',
          `Side by side and enlarged, perhaps, in fine patterns. At normal size, no: at quality ${en.quality('busy')} the changes are too small to see.`,
        ],
        [
          'My image is already below 2 MB. Do I need this?',
          'No, send it as it is. Saving it again as a JPG can even make it larger, though never above 2 MB.',
        ],
      ],
      'Need to remove the location and date? That happens here too, whatever size your image had before.',
      'Choose JPG for photos. As a PNG, a phone photo would have to lose pixels to fit.',
    ),
    ar: arabic(
      '2 ميجابايت',
      'صغّر الصورة إلى 2 ميجا أو أقل. لا تلاحظ عادةً فرقًا بالحجم العادي، وتحتفظ صورة الهاتف ببكسلاتها. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      [
        `احتفظت بكل بكسل. ونزل الملف من ${ar.before('busy')} إلى ${ar.size('busy')} بخفض الجودة وحدها إلى ${ar.quality('busy')}.`,
        `احتفظت بكل بكسل أيضًا بجودة ${ar.quality('calm')}. وكان حجم الأصل ${ar.before('calm')}.`,
        'لكل ما يصلح له الأصل تقريبًا: الطباعة الكبيرة، أو القص لاحقًا، أو تسليمها إلى مصمم.',
      ],
      { text: 'لأي حد آخر، اكتبه في الصفحة الرئيسية للأداة:' },
      [
        [
          'هل يمكن التمييز بين صورة 2 ميجابايت والأصل؟',
          `ربما في الأنماط الدقيقة، إذا كُبّرتا جنبًا إلى جنب. أما بالحجم العادي فلا، فالتغييرات عند الجودة ${ar.quality('busy')} أصغر من أن تُرى.`,
        ],
        [
          'صورتي أصغر من 2 ميجابايت أصلًا. هل أحتاج إلى هذا؟',
          'لا، أرسلها كما هي. فحفظها من جديد بصيغة JPG قد يكبّرها، وإن كانت لن تتجاوز 2 ميجابايت.',
        ],
      ],
      'تريد حذف مكان التصوير وتاريخه؟ يحدث ذلك هنا أيضًا، مهما كان حجم صورتك.',
      'اختر JPG للصور الفوتوغرافية. فصورة الهاتف بصيغة PNG لا بد أن تفقد بكسلات لتناسب الحد.',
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
        'Resize your image to 480 x 640 pixels, and either show all of it or fill the whole size. Free, no sign-up, and your image is never uploaded.',
      details: {
        heading: 'What happens to your photo at 480 x 640',
        note: noteEn,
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
            text: `Our photos came to ${en.size('busy')} and ${en.size('calm')} at quality ${en.quality('busy')}.`,
          },
        ],
        next: { text: 'For any other width and height, enter them on the main page:' },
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
            'Under “File size”, choose “Maximum size in KB”. The image keeps 480 by 640 pixels unless the limit is very low. The result shows its size.',
        },
        {
          question: 'My image is smaller than that. Will it get sharper?',
          answer: "No. It's stretched, which adds pixels but no detail. Look for a larger version.",
        },
        uploadedEn,
      ],
      goodToKnow: [
        'Rules for photos on official forms differ, so check what yours asks for besides the size.',
        'Choose PNG if the space around the image should be transparent instead of white.',
        'Location, date and camera details are removed.',
      ],
    },
    ar: {
      description:
        'غيّر حجم صورتك إلى 480 × 640 بكسل، مع إظهار الصورة كاملة أو ملء المقاس كله. مجانًا وبدون تسجيل، ولا تُرفع صورتك إلى أي مكان أبدًا.',
      details: {
        heading: 'ماذا يحدث لصورتك عند 480 × 640؟',
        note: noteAr,
        items: [
          {
            name: 'صورة هاتف طولية',
            text: 'تلتقط معظم الهواتف الصور بهذا الشكل، فلا يُقص منها شيء ولا يُضاف إليها شيء.',
          },
          {
            name: 'صورة ملتقطة بالعرض',
            text: `مع «إظهار الصورة كاملة» يصبح ارتفاعها ${height} بكسل، والأبيض فوقها وتحتها. ومع «ملء المقاس» يبقى ${width}% من العرض في الوسط.`,
          },
          {
            name: 'حجم الملف',
            text: `بلغت صورتانا ${ar.size('busy')} و${ar.size('calm')} بجودة ${ar.quality('busy')}.`,
          },
        ],
        next: { text: 'لأي عرض وارتفاع آخرين، اكتبهما في الصفحة الرئيسية للأداة:' },
      },
      faq: [
        {
          question: 'هل 480 × 640 مقاس طولي أم عرضي؟',
          answer: 'طولي: العرض 480 بكسل والارتفاع 640. إذا أراد النموذج صورة عرضية، فبدّل الرقمين.',
        },
        {
          question: 'يحدد النموذج حجم الملف أيضًا. كيف أضبط الاثنين؟',
          answer:
            'اختر «حجم أقصى بالكيلوبايت» تحت «حجم الملف». تحتفظ الصورة بمقاس 480 في 640 بكسل إلا إذا كان الحد منخفضًا جدًا. ويظهر المقاس مع النتيجة.',
        },
        {
          question: 'صورتي أصغر من هذا المقاس. هل ستصبح أوضح؟',
          answer: 'لا. تُمدَّد فتزيد بكسلاتها ولا تزيد تفاصيلها. ابحث عن نسخة أكبر منها.',
        },
        uploadedAr,
      ],
      goodToKnow: [
        'تختلف شروط الصور في النماذج الرسمية، فراجع ما يطلبه نموذجك غير المقاس.',
        'اختر PNG إذا أردت أن تكون المساحة حول الصورة شفافة لا بيضاء.',
        'يُحذف من الصورة مكان التقاطها وتاريخها وبيانات الكاميرا.',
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
