# Opening a ZIP

How `unzip` works, for whoever changes it. On staging only, in English and Arabic. The reader: `packages/pdf-core/src/zip/read/`. The work: `apps/tool-frame/src/archives/unpack.ts`. The view: `packages/ui/src/archive/unzip.tsx`.

It reads the list at the end of a ZIP and shows every name and size. Nothing comes out before the button, and then only what is ticked. Nothing is opened, started or shown. The tool never says that a file is safe, clean or without a virus: nobody has looked at it.

## What a ZIP can try

| Trick | What happens |
| --- | --- |
| More comes out than the list says | The file is stopped at the size it gave, and is not given out |
| Far too much in all | 1 GB comes out at most, whatever the list says. That is twice the 500 MB that may be chosen |
| Two files in the same bytes | Both are held back |
| `../../startup.bat`, `C:\…` | Only the last part of a name is used. The tool says that it led elsewhere |
| Signs that turn a name round, as in a "photo" that ends in `.exe` | Each such sign is shown by its number, and is taken out of the name |
| Another name before the file than in the list | Both names are shown |
| `.exe`, `.js`, `.bat` and others that start something | Always shown with their ending, and said (`runsWhenOpened`) |
| Names that Windows keeps for devices, such as `con` | They get a line in front |
| A wrong checksum, or a file that is shorter than it says | It is damaged, and not given out |

`fixtures/zips.ts` makes such a ZIP, and `e2e/unzip.spec.ts` opens it.

## Names in old letters

A ZIP says whether a name is in UTF-8. If not, nothing says which letters it is in. `guessEncoding` tries UTF-8, DOS (West and Arabic) and Windows (Arabic), and takes the one whose letters make words. Where a name has other letters than A to Z, a list to change it stands beside the files.

## Passwords

AES with 128, 192 and 256 bits, and ZipCrypto. The names are there without the password. One wrong password gives one answer, and nothing is ever guessed (hard rule 12).

## Limits

- No RAR, 7z or TAR, no ZIP in parts, and no way of packing but "stored" and "deflate".
- The first 1,000 files are listed and can be taken out.
- Folders are left out. Each file is saved by itself, and there is no ZIP of what came out. "Save all" starts one download after another. A browser may ask once whether that is allowed.
- `pnpm bench:tools unzip` measures it.
