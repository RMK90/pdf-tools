# Making a ZIP

How `zip` works, for whoever changes it. Public since S42, in seven languages. The writer: `packages/pdf-core/src/zip/write/`. The work: `apps/tool-frame/src/archives/`. The view: `packages/ui/src/archive/zip.tsx`. Which programs open a ZIP with a password, and what mail can hold, with sources: `docs/studies/zip-passwords.md`.

Files of any kind go into one ZIP: 1,000 files and 500 MB at most. A folder that is dropped comes as a file that nobody can read. It is named as a folder and is not packed.

## Passwords

| Choice | Kind | What the page says |
| --- | --- | --- |
| No password | none | Anyone can open it |
| Password | AES-256 (AE-2) | To open it, Windows needs a program such as 7-Zip, and a phone needs an app |

- The kind of 1990, ZipCrypto, is no longer written (S43). Windows 10 opens it without another program, but whoever knows twelve bytes of a file in it needs no password. `unzip` still reads it.
- **The texts judge no password:** no word of weak, strong or cracked, in any language. They say which programs open the ZIP. `packages/i18n/src/content/zip.test.ts` checks both tools.
- Only letters, digits and signs of an English keyboard, 99 at most. Programs do not agree on how other letters become a key.
- AES does not hide the names of the files, and the page says so. A ZIP inside the ZIP does, see below.
- The checksum of a file is not written: it would tell something about what is in it.
- The key and the seal of AES (PBKDF2 and HMAC with SHA-1) and the random numbers come from the browser. The rounds of AES are our own, once in the writer and once more in the reader: the counter of a ZIP counts from its first byte, that of the browser from its last. They are checked against FIPS 197 and against files of 7-Zip and pyzipper. No dependency was added.

## Every ZIP is opened again

After packing, a reader opens the ZIP with the same password and compares names, sizes and checksums with the files that went in. It shares no code of ours with the writer, and a test reads the imports of both. Only the library is the same: the writer uses `Deflate` of fflate, the reader `Inflate`. If anything differs there is no ZIP.

That other programs open them was tried by hand in S41 with `scripts/spikes/zip/make.ts <folder>` and `others.py`, and with 7-Zip and the shell of Windows 10. S43 tried 7-Zip again, once AES was the only kind. Do it again after a change of the writer.

## Hiding the names

A locked ZIP shows the names of its files to anyone, and the questions on the page say so. A tick, "Hide file names too", stands where a password is chosen, off by default (S42):

- The files go into a ZIP without a password, and that one alone into the locked ZIP. Whoever has no password sees one name, no day, and the size of all of it together.
- The ZIP inside is called `inside.zip`, in every language, so that not even the language shows. In several ZIPs it is `inside 1.zip`, `inside 2.zip`, or they would overwrite each other in one folder. The ZIP around it is `files.zip` and never has the name of a file.
- In other programs it opens in two steps, and the result says so. `unzip` opens both at once (`docs/tools/unzip.md`).
- The check opens both: the outer one with the password, then the one inside, and compares every file.
- Memory: the ZIP inside is one file as large as all of them. The browser seals a file in one piece, so this takes as much as one file of that size does without the tick. The limit of 500 MB is the same for both. One file of 450 MB went through with and without the tick in all three browsers of a computer with 32 GB. No phone was tried.

## Fit in one email

The size that is chosen is that of the **email**. Mail writes three bytes as four letters, so the ZIP gets the size divided by 1.37 (`email.ts`): 18.2 MB of 25, 14.5 of 20, 7.2 of 10.

1. Everything is packed as it is. If that fits, no file is touched.
2. If not, every file is made as small as it gets, and that is kept (`weigh` in `fit.ts`). A PDF goes through the work of `compress-to-size`, a JPG, PNG or WebP through the three levels of `compress-image`. What a ZIP says about each file is known to the byte (`weight.ts`), so the tool knows here whether it fits, and is never too hopeful.
3. If it fits, every file gives up the same part of its size (`shares`). What one cannot give, the others do.
4. If it does not fit, **no file is made smaller** and there is no ZIP. The tool says how large the ZIP would be at the least, and asks: several ZIPs that each fit in one email, or one ZIP of everything as it is. The result of the second says that it does not fit.

Step 2 works from the file as it was, and so does every other: nothing is made from a file that was made smaller before.

Not made smaller: signed PDFs, PDFs with a password, moving pictures, other kinds of files, and anything under 20 KB. The result names every file that was made smaller, with its sizes.

### Scans

A picture that covers more than half of a page is a scan, also when it comes in strips (`isScan` in `packages/pdf-core/src/compress/images.ts`). It stops at the step of 120 pixels per inch and quality 70, `SCAN_FLOOR`. The tick "Let scans go below 120 pixels per inch" under "More options", off by default, lets it go on to 72. Then the result says how many it has. `compress-to-size` itself has no such stop and works as before.

### Several ZIPs

`planned` in `fit.ts` and `spread.ts`, both without a browser and with tests at the border.

- Files stay in the order of the list if that takes no more ZIPs. Otherwise small files fill the gaps. The ZIPs come in the order of their first files.
- Files go in as they are. Only one that is too large for an email of its own is made smaller, as little as that needs. The question names these files before.
- A file that is too large even at its smallest is named, with that size, and stays out of the ZIPs. The result names it again.
- They are called "files 1 of 3.zip", in the language of the page, with zeros in front from ten on. Every file has a name that no other has in any of the ZIPs, as they may be extracted into one folder.
- Password, hidden names, hidden data and the second reader hold for every one of them. The size counts both layers.

## Without hidden data

A tick, off by default, folded away with the size of the email. It can ask a question of its own before that of the size. The password is kept through both.

- PDFs: what `inspect` finds and ticks by itself, with the same work, and the finished copy is searched again (`docs/tools/look-again.md`).
- JPG, PNG and WebP: camera data and other notes. The pixels are not touched.
- Every other file, such as Word or video, is not looked at, and the result says how many there were.

**What cannot be done is never packed silently.** Signed PDFs, PDFs with a password, HEIC, GIF, TIFF, SVG and raw pictures are named with the reason, before there is any ZIP, and a person chooses to leave them out or to take them as they are. The result names them again. The password that was typed is kept for that choice and forgotten when it is not made.

With the tick, files that were done have the first date a ZIP can name (1980), as the day of the last change tells something too.

The words of `inspect` hold here: never "clean", never "safe" (`docs/KEYWORDS.md`).

## Loading

Nothing of this is in the two worker files of the other tools. The view and the work are loaded by the pages of `zip` and `unzip` alone (`run.archives`), with a worker of their own. For `zip`, the engine and the worker for pictures are started before a file is open too, since nothing is loaded after that. A build without these tools has none of it (`__ARCHIVES__` in `apps/tool-frame/vite.config.ts`).

## Limits

- No folders inside the ZIP. Duplicate names get a number.
- No ZIP over 4 GB, which the limit on files rules out.
- The hour in a ZIP has no zone. It is the one of this device, with the moment for every zone beside it.
- `pnpm bench:tools zip` measures it, with a password and the names hidden, which is the most work.
