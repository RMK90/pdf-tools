import { devices } from '@playwright/test';
import config from './playwright.config.ts';

/** For "pnpm test:changed": the test files it names, whole, and of all others what is marked @cross. */
const chosen = (process.env.E2E_SPECS ?? '').split(',').map((name) => `**/${name}`);
const use = devices['Desktop Chrome'];
export default {
  ...config,
  projects: [
    { name: 'changed', use, testMatch: chosen },
    { name: 'cross', use, testIgnore: chosen, grep: /@cross/ },
  ],
};
