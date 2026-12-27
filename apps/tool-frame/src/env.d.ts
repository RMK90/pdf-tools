/** Set at build time from the site config and the tool registry. */
/** False in builds for production: measurements are for testing. */
declare const __DIAGNOSTICS__: boolean;
declare const __SHELL_ORIGIN__: string;
declare const __TOOLS__: readonly import('@pdf-tools/tools').FrameTool[];
declare const __LIMITS__: import('@pdf-tools/config').SiteConfig['limits'];

/** One script for each language of the build, made by "vite.config.ts". */
declare module 'virtual:words' {
  interface Words {
    readonly catalogue: import('@pdf-tools/i18n/words').Catalogue;
    /** By tool id. */
    readonly texts: Readonly<Record<string, import('@pdf-tools/tools').FrameText>>;
  }
  export const loadWords: Readonly<
    Partial<Record<import('@pdf-tools/i18n/words').Locale, () => Promise<Words>>>
  >;
}
