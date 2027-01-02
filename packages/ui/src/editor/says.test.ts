import { readdirSync, readFileSync } from 'node:fs';
import { toolContent } from '@pdf-tools/i18n';
import { expect, test } from 'vitest';

/** The type check does not know the sentences of a tool, and one that is missing stops the whole window. */
test('the editor says nothing that it has no words for', () => {
  const folder = new URL('./', import.meta.url);
  const used = new Set(
    readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((file) => /(?<!\.test)\.tsx?$/.test(file))
      .flatMap((file) =>
        Array.from(
          readFileSync(new URL(file.replaceAll('\\', '/'), folder), 'utf8').matchAll(
            /\bsays\(\s*'(\w+)'/g,
          ),
          ([, key]) => key,
        ),
      ),
  );
  expect(used.size).toBeGreaterThan(50);
  const { labels } = toolContent['edit-pdf'] ?? {};
  const missing = Object.entries(labels ?? {}).flatMap(([locale, { says = {} }]) =>
    [...used].filter((key) => key !== undefined && !(key in says)).map((key) => `${locale}: ${key}`),
  );
  expect(missing).toEqual([]);
});
