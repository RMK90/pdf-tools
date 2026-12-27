import { readdirSync } from 'node:fs';
import path from 'node:path';

/** Every file that is uploaded and served, by the path a browser asks for. */
export function servedFiles(root: string): { file: string; url: string }[] {
  return (
    readdirSync(root, { recursive: true, withFileTypes: true })
      // The pages for unknown addresses are checked there.
      .filter(({ name }) => !name.startsWith('_') && name !== '404.html')
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = path
          .relative(root, path.join(entry.parentPath, entry.name))
          .replaceAll('\\', '/');
        return { file, url: `/${file.replace(/(^|\/)index\.html$/, '$1')}` };
      })
  );
}

/** Every page, and the first file of each other kind, by the ending of its name. */
export function pagesAndSample(files: ReturnType<typeof servedFiles>) {
  const isPage = ({ file }: { file: string }) => file.endsWith('.html');
  const others = files.filter((one) => !isPage(one));
  const byKind = new Map(others.map((one) => [path.extname(one.file), one]));
  return [...files.filter(isPage), ...byKind.values()];
}

export async function eightAtATime<Item>(
  items: readonly Item[],
  work: (item: Item) => Promise<void>,
) {
  const left = [...items];
  const line = async () => {
    for (let item = left.shift(); item !== undefined; item = left.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: 8 }, line));
}
