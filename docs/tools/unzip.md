# Opening a ZIP

How `unzip` works, for whoever changes it. Public since S42, in English and Arabic. The reader: `packages/pdf-core/src/zip/read/`. The work: `apps/tool-frame/src/archives/unpack.ts`. The view: `packages/ui/src/archive/unzip.tsx`.

It reads the list at the end of a ZIP and shows every name and size. Nothing comes out before the button, and then only what is ticked. Nothing is opened, started or shown. The tool never says that a file is safe, clean or without a virus: nobody has looked at it.

## What a ZIP can try

| Trick | What happens |
| --- | --- |
| More comes out than the list says | The file is stopped at the size it gave, and is not given out |
| Far too much in all | 1 GB comes out at most, whatever the list says. That is twice the 500 MB that may be chosen |
| Two files in the same bytes | Both are held back |
| `../../startup.bat`, `C:\…` | Only the last part of a name is used. The tool says that it led elsewhere |
| Characters that turn a name round, as in a "photo" that ends in `.exe` | Each is shown by its number, and left out of the name |
| Another name before the file than in the list | Both names are shown |
| `.exe`, `.js`, `.bat` and others that start something | Always shown with their ending, and said (`runsWhenOpened`) |
| Names that Windows keeps for devices, such as `con` | They get a line in front |
| A wrong checksum, or a file that is shorter than it says | It is damaged, and not given out |

`fixtures/zips.ts` makes such a ZIP, and `e2e/unzip.spec.ts` opens it.

## Names in an old encoding

A ZIP says whether a name is in UTF-8. If not, nothing says which letters it is in. `guessEncoding` tries UTF-8, DOS (West and Arabic) and Windows (Arabic), and takes the one whose letters make words. Where a name has other letters than A to Z, a list to change it stands beside the files.

## Passwords

AES with 128, 192 and 256 bits, and ZipCrypto, the kind of 1990, which `zip` does not write. The page says that such older passwords are opened too. For tests, `fixtures/zips.ts` writes ZipCrypto. The names are there without the password. One wrong password gives one answer, and nothing is ever guessed (hard rule 12).

## A ZIP inside the ZIP

`zip` hides names by packing the files into a ZIP inside the locked one (`docs/tools/zip.md`). **That one is opened too, at once** (S43): after the password the result has the files of the ZIP inside, and one line says so.

- Only when it is the one file in the outer ZIP (folders do not count), that file has a password, and its name ends in `.zip` (`holdsLockedZip`). In the list it has the line "Its files are extracted too."
- **One level, never deeper:** a ZIP can hold ZIPs without end. A ZIP in the inner one is a file like any other. So is a ZIP in an outer one without a password. Both keep the line "Save it, then open it here."
- The inner one has passed its own seal or checksum before it is read. Then every rule of this page holds for it: names, shared bytes, sizes, checksums and the first 1,000 files. The 1 GB counts both, the inner ZIP and what comes out of it.
- Nobody saw its names in a list before. So what a name tries, and that a file can start a program, stands beside each file in the result.
- It stays closed, and can be saved as it is, when it is damaged or no ZIP, when any file in it has a password, or when nothing at all comes out of it. One line says which. The password of the outer one is never tried on it.
- The encoding of its names is guessed and cannot be changed there.

The work is `openInside` in `apps/tool-frame/src/archives/work.ts`, with its tests in `archives.test.ts`. `e2e/zip.spec.ts` goes in and out, `e2e/unzip.spec.ts` tries a hostile one.

## What is missing

Without the password, or with nothing ticked, the button says what is missing, beside the field, and the focus goes there. A screen reader reads it.

## Limits

- No RAR, 7z or TAR, no ZIP in parts, and no way of packing but "stored" and "deflate".
- The first 1,000 files are listed and can be extracted.
- Folders are left out. Each file is saved by itself, and there is no ZIP of what came out. "Save all" starts one download after another. A browser may ask once whether that is allowed.
- `pnpm bench:tools unzip` measures it.
