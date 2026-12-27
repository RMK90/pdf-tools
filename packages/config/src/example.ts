/**
 * Settings of a made-up production site, for tests and for the dry run of a deployment. Names that
 * end in ".example" can never exist.
 */
export const exampleSettings = {
  SITE_NAME: 'Example PDF Tools',
  SITE_LOCALES: 'en,ar',
  SHELL_ORIGIN: 'https://shell.pdf-tools.example',
  TOOL_ORIGIN: 'https://tool.pdf-tools.example',
  OPERATOR_NAME: 'Example Operator',
  CONTACT_EMAIL: 'contact@pdf-tools.example',
  GOVERNING_LAW_EN: 'the law of Examplia',
  GOVERNING_LAW_AR: 'قانون إكزامبليا',
} as const;

export const exampleProduction = { SITE_ENV: 'production', ...exampleSettings } as const;
