/** Set at build time from the site config and the tool registry. */
/** False in builds for production: measurements are for testing. */
declare const __DIAGNOSTICS__: boolean;
/** False in builds without a page for ID photos. */
declare const __ID_PHOTO__: boolean;
/** False in builds without the tool that reads scans. */
declare const __SCANS__: boolean;
/** False in builds that do not look for the tables of scanned pages (docs/tools/scan-to-excel.md). */
declare const __SCAN_TABLES__: boolean;
/** False in builds without the tool that makes Excel files. */
declare const __EXCEL__: boolean;
/** False in builds without the tool for several kinds of work on one file. */
declare const __EDITOR__: boolean;
/** False in builds without the tools for ZIP files. */
declare const __ARCHIVES__: boolean;
/** False in builds without the home page with "Open a file". */
declare const __OPEN_FILE__: boolean;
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

/** The sizes and words for ID photos, a script for each language too. */
declare module 'virtual:id-photo' {
  interface IdPhotos {
    readonly choices: import('@pdf-tools/ui/id-photo.tsx').PhotoChoices;
    readonly words: import('@pdf-tools/i18n/words').PhotoToolWords;
  }
  export const loadPhotoWords: Readonly<
    Partial<Record<import('@pdf-tools/i18n/words').Locale, () => Promise<IdPhotos>>>
  >;
}

/** What the card "Open a file" says, and the tools it leads to. */
declare module 'virtual:home' {
  interface HomeCard {
    readonly card: { readonly title: string; readonly text: string };
    readonly open: import('@pdf-tools/i18n/words').OpenWords;
    readonly tools: readonly import('@pdf-tools/ui/open-file.tsx').OpenTool[];
  }
  export const loadHomeWords: Readonly<
    Partial<Record<import('@pdf-tools/i18n/words').Locale, () => Promise<HomeCard>>>
  >;
}
