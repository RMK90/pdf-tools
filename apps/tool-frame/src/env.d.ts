/** Set at build time from the site config and the tool registry. */
/** False in builds for production: measurements are for testing. */
declare const __DIAGNOSTICS__: boolean;
declare const __SHELL_ORIGIN__: string;
declare const __TOOLS__: readonly import('@pdf-tools/tools').FrameTool[];
declare const __LIMITS__: import('@pdf-tools/config').SiteConfig['limits'];
