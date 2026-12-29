import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/dist/',
    '**/dist-*/',
    '**/.astro/',
    '**/coverage/',
    'corpus/',
    'corpus-reports/',
    'competitor-test/',
    'bench-traces/',
    // Fetched by scripts and studies, and ignored by Git. ESLint does not read ".gitignore".
    'public-files/',
    'spike-files/',
    'arabic-check/',
    'playwright-report/',
    'test-results/',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [eslint.configs.recommended, tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  // Type-aware rules do not run in .astro files. "astro check" covers their types.
  { files: ['**/*.astro'], extends: [eslint.configs.recommended, tseslint.configs.strict] },
  astro.configs.recommended,
  prettier,
);
