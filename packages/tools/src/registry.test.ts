import { buildPages } from './pages.ts';
import { expect, test } from 'vitest';
import { optionFields } from './fields.ts';
import { groups, groupTools } from './groups.ts';
import { tools } from './registry.ts';

test('every tool leads on to three to five others, and every tool can be reached', () => {
  for (const { id, related } of tools) {
    expect([id, related.length >= 3 && related.length <= 5]).toEqual([id, true]);
  }
  const reached = new Set(tools.flatMap(({ related }) => related));
  expect(tools.map(({ id }) => id).filter((id) => !reached.has(id))).toEqual([]);
});

test('after a result, two or three tools follow, except where none can', () => {
  // A protected file would ask for its password again. Text, answers and archives go nowhere.
  const ends = ['protect', 'pdf-to-text', 'pdf-to-word', 'pdf-to-excel', 'compare', 'zip', 'unzip'];
  for (const { id, next } of tools) {
    const isRight = ends.includes(id) ? next.length === 0 : next.length === 2 || next.length === 3;
    expect([id, isRight]).toEqual([id, true]);
  }
});

test('the home page has every tool once, in groups that are not empty', () => {
  const grouped = groupTools(tools);
  expect(grouped.map(({ group }) => group)).toEqual(groups);
  expect(grouped.flatMap(({ tools: inside }) => inside).toSorted(byId)).toEqual(
    tools.toSorted(byId),
  );
});

test('a group without tools is left out', () => {
  expect(
    groupTools(tools.filter(({ group }) => group !== 'edit')).map(({ group }) => group),
  ).toEqual(groups.filter((group) => group !== 'edit'));
});

const byId = (one: { id: string }, other: { id: string }) => one.id.localeCompare(other.id);

/** The addresses chosen in docs/KEYWORDS.md. After the launch, changing one needs a redirect. */
test('pages have the addresses that people search for', () => {
  const paths = buildPages(tools, ['en', 'ar']).map(({ path }) => path);
  const sizes = ['100kb', '200kb', '300kb', '500kb', '1mb', '2mb', '3mb', '5mb', '10mb'];
  const pictureSizes = ['20kb', '50kb', '100kb', '200kb', '500kb', '1mb', '2mb'];
  const inArabic = (size: string) => size.replace(/kb$/, '-كيلو-بايت').replace(/mb$/, '-ميجا');
  expect(paths).toEqual(
    expect.arrayContaining([
      '/en/extract-pages-from-pdf/',
      '/en/delete-pages-from-pdf/',
      ...sizes.map((size) => `/en/compress-pdf-to-specific-size/compress-pdf-to-${size}/`),
      ...sizes.map((size) => `/ar/ضغط-ملف-pdf-إلى-حجم-محدد/ضغط-pdf-إلى-${inArabic(size)}/`),
      ...pictureSizes.map((size) => `/en/resize-image/resize-image-to-${size}/`),
      ...pictureSizes.map((size) => `/ar/تغيير-حجم-الصورة/تصغير-حجم-الصورة-إلى-${inArabic(size)}/`),
      '/en/resize-image/resize-image-to-480x640/',
      '/ar/تغيير-حجم-الصورة/تغيير-حجم-الصورة-إلى-480-640/',
      '/ar/تحويل-pdf-إلى-صورة/',
      '/ar/حماية-ملف-pdf-بكلمة-سر/',
      '/ar/إزالة-كلمة-السر-من-ملف-pdf/',
      '/ar/إضافة-علامة-مائية-على-pdf/',
      '/ar/قص-هوامش-pdf/',
      '/en/repair-pdf/',
      '/ar/إصلاح-ملف-pdf/',
      '/en/image-converter/png-to-jpg/',
      '/ar/تحويل-صيغة-الصورة/تحويل-webp-إلى-png/',
      '/en/compress-image/',
      '/ar/ضغط-الصور/',
      '/en/pdf-to-text/',
      '/ar/تحويل-pdf-إلى-نص/',
      '/en/crop-image/',
      '/ar/قص-الصور/',
      '/en/bates-numbering-pdf/',
      '/ar/ترقيم-ملفات-pdf/',
      '/en/compare-pdf/',
      '/ar/مقارنة-ملفين-pdf/',
      '/en/redact-pdf/',
      '/ar/حذف-نص-من-pdf/',
      '/en/ocr-pdf/',
      '/ar/تحويل-pdf-ممسوح-ضوئيا-الى-نص/',
    ]),
  );
});

/** Bold letters are 0.36 MB more to load (D-109). */
test('only tools that offer bold load the bold fonts', () => {
  const loads = tools.filter(({ run }) => run.offersBold === true);
  expect(loads.map(({ id }) => id).toSorted()).toEqual([
    'add-text',
    'bates',
    'edit-pdf',
    'header-footer',
    'page-numbers',
    'watermark',
  ]);
  const hasSwitch = tools.filter(({ options }) =>
    optionFields(options).some(({ name }) => name === 'bold'),
  );
  expect(hasSwitch.map(({ id }) => id).toSorted()).toEqual([
    'bates',
    'header-footer',
    'page-numbers',
    'watermark',
  ]);
  for (const { options } of hasSwitch) expect(options.parse({})).toMatchObject({ bold: false });
});
