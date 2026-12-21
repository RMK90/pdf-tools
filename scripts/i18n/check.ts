import { catalogues, checkCatalogues, checkContent, locales, toolContent } from '@pdf-tools/i18n';

const problems = [
  ...checkCatalogues(catalogues, 'en'),
  ...checkContent(toolContent, Object.keys(locales)),
];

for (const problem of problems) console.error(problem);
if (problems.length > 0) {
  process.exitCode = 1;
} else {
  console.log(`All text is complete in ${Object.keys(locales).join(', ')}.`);
}
