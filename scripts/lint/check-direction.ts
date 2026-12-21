import { globSync, readFileSync } from 'node:fs';
import { findPhysicalDirections } from './direction.ts';

const files = globSync('{apps,packages}/**/*.{astro,css,ts,tsx}', {
  exclude: (name) => /^(?:node_modules|dist|\.astro)$/.test(name.replace(/^.*[\\/]/, '')),
});
if (files.length === 0) throw new Error('Found no files to check.');

let count = 0;
for (const file of files) {
  for (const { line, text } of findPhysicalDirections(readFileSync(file, 'utf8'), file)) {
    console.error(`${file}:${String(line)}: "${text}" is tied to one side`);
    count += 1;
  }
}
if (count > 0) {
  console.error('\nUse logical utilities and properties, such as ms-, pe-, start-, text-start.');
  process.exitCode = 1;
}
