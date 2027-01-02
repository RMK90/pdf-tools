const OWN_SCRIPT = /<script type="module" src="\/_astro\/([^"]+)"><\/script>/g;
/** Only what a file needs before it can run. What it asks for later is written "import(". */
const IMPORTED = /(?:\bimport|\bfrom) ?["']\.\/([^"']+\.js)["']/g;

/**
 * Names the files that the scripts of a page import, before those that import them. A browser hears of them
 * with the page then, and not one after another, which costs a phone on a weak line a round trip for each.
 * They are ordinary scripts of the page, which every policy of ours lets through. A module runs once, however
 * often it is named.
 */
export function withEarlyScripts(html: string, codeOf: (name: string) => string): string {
  const named = new Set<string>();
  const inOrder = (name: string): readonly string[] => {
    if (named.has(name)) return [];
    named.add(name);
    const imported = [...codeOf(name).matchAll(IMPORTED)].map(([, one]) => one ?? '');
    return [...imported.flatMap(inOrder), name];
  };
  return html.replace(OWN_SCRIPT, (_script, name: string) =>
    inOrder(name)
      .map((one) => `<script type="module" src="/_astro/${one}"></script>`)
      .join(''),
  );
}
