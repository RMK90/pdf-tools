/** Set at build time from the site config and the tool registry. */
declare const __SHELL_ORIGIN__: string;
declare const __TOOLS__: readonly import('@pdf-tools/tools').FrameTool[];
declare const __LIMITS__: import('@pdf-tools/config').SiteConfig['limits'];
