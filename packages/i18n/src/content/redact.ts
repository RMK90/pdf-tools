import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const redact: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Redact PDF online free - black out text permanently',
      description:
        'Black out names, numbers and pictures in a PDF for good. What is under a box is removed from the file, not just covered. Your file stays on your device.',
      h1: 'Redact a PDF',
      intro:
        'Draw boxes over what nobody should read. The tool takes the letters and the parts of pictures under them out of the file, and then opens the result to check that nothing is left there.',
      howTo: [
        'Choose your PDF, or drop it on the tool.',
        'Draw a box over everything that should go. Make boxes a little wider than the words.',
        'Choose black or white, and select “Redact”.',
        'Look at each finished page, and at the list of places where the same words still are.',
        'Download the new file. Keep the original where only you can open it.',
      ],
      faq: [
        {
          question: 'Is the text really gone, or only covered?',
          answer:
            'It is gone. Many programs only draw a black box on top, and the words below can still be copied. This tool takes the letters out of the file, then reads its own result again. If anything is left under a box, you get no file.',
        },
        {
          question: 'What else is removed from the file?',
          answer:
            'Bookmarks, attachments, scripts, properties such as title and author, and the tags that screen readers use, always and for the whole file, since words can hide there. This makes the new file harder to use for people who rely on a screen reader.',
        },
        {
          question: 'Can someone still guess what was there?',
          answer:
            'Sometimes. The size of a box shows about how long a word was. If only a few names are possible, that can be enough. Draw boxes wider than the words, or over the whole line.',
        },
        {
          question: 'Is the same name removed on other pages too?',
          answer:
            'Only what you mark goes. Afterwards the tool searches the rest of the text for the same words and lists where they are, so that you can mark them as well. It cannot search in pictures, and it does not know other spellings or nicknames.',
        },
        {
          question: 'Does it work on scans and photos?',
          answer:
            'Yes. The part of the picture under a box is wiped out. If the scan also has text to search in, the letters under the box go too. Look for the same words on other pages yourself, since a picture cannot be searched.',
        },
        {
          question: 'What if the tool refuses my file?',
          answer:
            'Then something under a box could not be taken out safely, and a file that only looks redacted would be worse than none. Turn the pages into pictures, make a PDF of them, and redact that one.',
        },
        {
          question: 'What happens to a signature or a form?',
          answer:
            'A digital signature is removed, because the file is no longer the one that was signed. A form field that a box touches goes as a whole, also where the same value is shown in another place. The other fields can still be filled in.',
        },
      ],
    },
    ar: {
      title: 'حذف نص من ملف PDF نهائيًا مجانًا - طمس وإخفاء النص',
      description:
        'اطمس الأسماء والأرقام والصور في ملف PDF نهائيًا. تحذف الأداة ما تحت المستطيل من الملف نفسه ولا تكتفي بتغطيته، ويبقى ملفك على جهازك.',
      h1: 'حذف نص من ملف PDF نهائيًا',
      intro:
        'ارسم مستطيلات فوق ما لا تريد أن يقرأه أحد. تحذف الأداة الحروف وأجزاء الصور التي تحتها من الملف، ثم تفتح الملف الناتج لتتأكد من أن شيئًا لم يبقَ هناك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'ارسم مستطيلًا فوق كل ما تريد حذفه، واجعله أعرض قليلًا من الكلمات.',
        'اختر الأسود أو الأبيض، ثم اضغط «اطمس».',
        'راجع كل صفحة بعد الطمس، وراجع قائمة المواضع التي بقيت فيها الكلمات نفسها.',
        'نزّل الملف الجديد، واحتفظ بالأصل في مكان لا يفتحه غيرك.',
      ],
      faq: [
        {
          question: 'هل يُحذف النص فعلًا أم يُغطّى فقط؟',
          answer:
            'يُحذف. ترسم برامج كثيرة مستطيلًا أسود فوق الكلمات فقط، فيبقى نسخها من تحته ممكنًا. أما هذه الأداة فتحذف الحروف من الملف ثم تقرأ الناتج من جديد. وإذا بقي شيء تحت أحد المستطيلات فلن تعطيك ملفًا.',
        },
        {
          question: 'ما الذي تحذفه الأداة أيضًا من الملف؟',
          answer:
            'تحذف دائمًا ومن الملف كله الإشارات المرجعية والمرفقات والبرامج النصية، وخصائص مثل العنوان والمؤلف، والوسوم التي تعتمد عليها قارئات الشاشة، لأن الكلمات قد تختبئ فيها. لذلك يصعب استخدام الملف الجديد على من يعتمد على قارئ شاشة.',
        },
        {
          question: 'هل يستطيع أحد تخمين ما كان مكتوبًا؟',
          answer:
            'أحيانًا. يكشف حجم المستطيل طول الكلمة تقريبًا، وقد يكفي ذلك إذا كانت الأسماء المحتملة قليلة. ارسم المستطيل أعرض من الكلمات، أو فوق السطر كله.',
        },
        {
          question: 'هل تحذف الأداة الاسم نفسه من الصفحات الأخرى؟',
          answer:
            'لا تحذف إلا ما تحدده. وبعد الطمس تبحث عن الكلمات نفسها في بقية النص وتعرض لك مواضعها لتحددها أيضًا. لكنها لا تبحث داخل الصور، ولا تعرف الكتابات الأخرى للاسم أو الألقاب.',
        },
        {
          question: 'هل تعمل على الصور والملفات الممسوحة ضوئيًا؟',
          answer:
            'نعم. تمحو الأداة جزء الصورة الذي تحت المستطيل، وتحذف معه حروف النص القابل للبحث إن وُجد. ابحث بنفسك عن الكلمات نفسها في الصفحات الأخرى، لأن الأداة لا تبحث داخل الصور.',
        },
        {
          question: 'ماذا أفعل إذا رفضت الأداة ملفي؟',
          answer:
            'معنى ذلك أن شيئًا تحت أحد المستطيلات تعذّر حذفه بأمان، والملف الذي يبدو مطموسًا وليس كذلك أسوأ من عدمه. حوّل الصفحات إلى صور، واصنع منها ملف PDF، ثم اطمس فيه ما تريد.',
        },
        {
          question: 'ماذا يحدث للتوقيع الرقمي وحقول النموذج؟',
          answer:
            'تزيل الأداة التوقيع الرقمي لأن الملف لم يعد هو الذي وُقّع. أما حقل النموذج الذي يلمسه مستطيل فتحذفه كاملًا، حتى حيث تظهر القيمة نفسها في موضع آخر. وتبقى الحقول الأخرى قابلة للتعبئة.',
        },
      ],
    },
  },
  summary: {
    en: 'Black out text and pictures so that they are really gone.',
    ar: 'اطمس النصوص والصور بحيث تُحذف فعلًا من الملف.',
  },
  keywords: {
    en: [
      'blackout pdf',
      'hide text in pdf',
      'remove text from pdf',
      'black out',
      'censor',
      'names',
    ],
    ar: ['طمس', 'إخفاء النص', 'مسح الكتابة من pdf', 'تغطية', 'تظليل بالأسود', 'أسماء'],
  },
  labels: {
    en: {
      start: 'Redact',
      working: 'Taking it out and checking the result…',
      done: 'It is gone. Look at each page before you save.',
      options: {
        colour: { label: 'Colour of the boxes', choices: { black: 'Black', white: 'White' } },
      },
    },
    ar: {
      start: 'اطمس',
      working: 'جارٍ الحذف وفحص الناتج…',
      done: 'حُذف ما حددته. راجع كل صفحة قبل الحفظ.',
      options: {
        colour: { label: 'لون المستطيلات', choices: { black: 'أسود', white: 'أبيض' } },
      },
    },
  },
  variants: {},
};
