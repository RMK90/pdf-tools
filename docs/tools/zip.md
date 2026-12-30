# Making a ZIP

How `zip` works, for whoever changes it. On staging only. The writer: `packages/pdf-core/src/zip/write/`. The work: `apps/tool-frame/src/archives/`. The view: `packages/ui/src/archive/zip.tsx`. Which password opens where, and what mail can hold, with sources: `docs/studies/zip-passwords.md`.

Files of any kind go into one ZIP: 1,000 files and 500 MB at most. A folder that is dropped comes as a file that nobody can read. It is named as a folder and is not packed.

## Passwords

| Choice | Kind | What the page says |
| --- | --- | --- |
| No password | none | Anyone can open it |
| Strong | AES-256 (AE-2) | Windows does not open it by itself |
| Weak | ZipCrypto | Opens in Windows 10 by itself. It can be cracked, and is not for private files |

- The weak kind is never called protection.
- Only letters, digits and signs of an English keyboard, 99 at most. Programs do not agree on how other letters become a key.
- No kind hides the names of the files, and the page says so.
- With AES the checksum of a file is not written: it would tell something about what is in it.
- The key and the seal of AES (PBKDF2 and HMAC with SHA-1) and the random numbers come from the browser. The rounds of AES are our own, once in the writer and once more in the reader: the counter of a ZIP counts from its first byte, that of the browser from its last. They are checked against FIPS 197 and against files of 7-Zip and pyzipper. No dependency was added.

## Every ZIP is opened again

After packing, a reader opens the ZIP with the same password and compares names, sizes and checksums with the files that went in. It shares no code of ours with the writer, and a test reads the imports of both. Only the library is the same: the writer uses `Deflate` of fflate, the reader `Inflate`. If anything differs there is no ZIP.

That other programs open them was tried by hand with `scripts/spikes/zip/make.ts <folder>` and `others.py`, and with 7-Zip and the shell of Windows 10. Do it again after a change of the writer.

## Fit in one email

The size that is chosen is that of the **email**. Mail writes three bytes as four letters, so the ZIP gets the size divided by 1.37 (`email.ts`): 18.2 MB of 25, 14.5 of 20, 7.2 of 10.

1. Everything is packed as it is. If that fits, no file is touched.
2. If not, every file that can be made smaller gives up the same part of its size (`shares`). A PDF goes through the work of `compress-to-size`, a JPG, PNG or WebP through the three levels of `compress-image`.
3. What one file cannot give, the others do, in three rounds at most (`fit.ts`).
4. If it still does not fit, the ZIP is given all the same, and the tool says how large it is and how large it could be.

Not made smaller: signed PDFs, PDFs with a password, moving pictures, other kinds of files, and anything under 20 KB. The result names every file that was made smaller, with its sizes. Work starts from the file as it was in each round, never from one that was made smaller before.

## Without hidden data

A tick, off by default, folded away with the size of the email.

- PDFs: what `inspect` finds and ticks by itself, with the same work, and the finished copy is searched again (`docs/tools/look-again.md`).
- JPG, PNG and WebP: camera data and other notes. The pixels are not touched.
- Every other file, such as Word or video, is not looked at, and the result says how many there were.

**What cannot be done is never packed silently.** Signed PDFs, PDFs with a password, HEIC, GIF, TIFF, SVG and raw pictures are named with the reason, before there is any ZIP, and a person chooses to leave them out or to take them as they are. The result names them again. The password that was typed is kept for that choice and forgotten when it is not made.

With the tick, files that were done have the first date a ZIP can name (1980), as the day of the last change tells something too.

The words of `inspect` hold here: never "clean", never "safe" (`docs/KEYWORDS.md`).

## Loading

Nothing of this is in the two worker files of the other tools. The view and the work are loaded by the pages of `zip` and `unzip` alone (`run.archives`), with a worker of their own. For `zip`, the engine and the worker for pictures are started before a file is open too, since nothing is loaded after that. A build without these tools has none of it (`__ARCHIVES__` in `apps/tool-frame/vite.config.ts`).

## Limits

- No folders inside the ZIP. Equal names get a number.
- No ZIP over 4 GB, which the limit on files rules out.
- The hour in a ZIP has no zone. It is the one of this device, with the moment for every zone beside it.
- `pnpm bench:tools zip` measures it, with a strong password.
